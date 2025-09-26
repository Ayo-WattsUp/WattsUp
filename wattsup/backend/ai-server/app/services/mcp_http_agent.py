# app/services/mcp_http_agent.py

import json
import logging
import httpx
import inspect
import time
from typing import Any, Dict, List, Optional, Callable
from urllib.parse import urlparse

from pydantic.types import SecretStr
from app.core.config import settings
from app.services.mcp_exceptions import MCPConnectionError, MCPProtocolError, MCPResponseError


logger = logging.getLogger(__name__)

def _secret_to_str(v) -> str:
    if isinstance(v, SecretStr):
        return v.get_secret_value() or ""
    return "" if v is None else str(v)

def _preview(text: str, n: int = 300) -> str:
    if text is None:
        return ""
    t = text if isinstance(text, str) else str(text)
    return t[:n] + ("..." if len(t) > n else "")

def _redact_headers(h: Dict[str, str]) -> Dict[str, str]:
    redact_keys = {"authorization", "x-api-key", "api-key", "proxy-authorization"}
    return {k: ("<redacted>" if k.lower() in redact_keys else v) for k, v in h.items()}

def _redact_request_body(d: Dict[str, Any]) -> Dict[str, Any]:
    try:
        if not isinstance(d, dict):
            return d
        dd = json.loads(json.dumps(d))  # deep copy
        # redaction
        if "mcp_servers" in dd and isinstance(dd["mcp_servers"], list):
            for s in dd["mcp_servers"]:
                if isinstance(s, dict):
                    # nothing sensitive here normally, but keep shape visible
                    pass
        if "messages" in dd:
            # 메시지는 길기 때문에 길이만 남김
            dd["messages"] = f"<{len(d.get('messages', []))} messages>"
        if "model" in dd:
            pass
        return dd
    except Exception:
        return {"_body_preview": _preview(str(d), 300)}

def _enable_httpx_debug_if_needed():
    # 환경변수나 설정으로 토글하고 싶다면 settings.mcp_http_debug 같은 값으로도 가능
    debug_flag = getattr(settings, "mcp_http_debug", None)
    if str(debug_flag).lower() in ("1", "true", "yes", "on"):
        logging.getLogger("httpx").setLevel(logging.DEBUG)
        logging.getLogger("httpcore").setLevel(logging.DEBUG)

class MCPHttpAgent:
    def __init__(self):
        self.api_key = _secret_to_str(settings.mcp_api_key)
        self.model = _secret_to_str(settings.mcp_model)
        self.api_base = _secret_to_str(settings.mcp_api_base).rstrip("/")
        # 승수 (주석 했음)
        # 예: 외부 https://.../ai/mcp  또는 내부 http://ai-server:8000/mcp
        # self.mcp_http_url = (
        #     _secret_to_str(getattr(settings, "mcp_http_server_url", "")) or
        #     "http://127.0.0.1:8000/mcp"
        # ).rstrip("/")

        # 승수 (추가했음)
        # self.mcp_http_url = (
        #     _secret_to_str(getattr(settings, "mcp_http_server_url", "")) or
        #     "http://127.0.0.1:8000/mcp"
        # )

        # 승수 (추가했음)
        # 수정된 부분: URL이 항상 슬래시(/)로 끝나도록 보장
        self.mcp_http_url = (
            # _secret_to_str(getattr(settings, "mcp_http_server_url", "")) or
            "https://j13a201a.p.ssafy.io/ai/mcp"
        ).rstrip("/")

        _enable_httpx_debug_if_needed()
        logger.info("[MCPHttpAgent]init api_base=%s mcp_http_url=%s model=%s",
                    self.api_base, self.mcp_http_url, self.model or "<none>")

    # ---------- 유틸 ----------

    @staticmethod
    def _guess_openapi_candidates(base_url: str) -> List[str]:
        """
        외부(엣지): https://host/ai/mcp → /ai/mcp/openapi.json → /ai/openapi.json → /openapi.json
        내부(직통): http://host:8000/mcp → /mcp/openapi.json → /openapi.json
        """
        cand: List[str] = []
        p = urlparse(base_url)
        scheme_netloc = f"{p.scheme}://{p.netloc}"
        path = (p.path or "").rstrip("/")

        if path and path != "/":
            cand.append(f"{scheme_netloc}{path}/openapi.json")
            if path.endswith("/mcp"):
                ai_base = path[:-len("/mcp")] or "/"
                if ai_base != "/":
                    cand.append(f"{scheme_netloc}{ai_base}/openapi.json")
                cand.append(f"{scheme_netloc}/openapi.json")
        else:
            cand.append(f"{scheme_netloc}/openapi.json")

        # dedup
        seen, dedup = set(), []
        for u in cand:
            if u not in seen:
                dedup.append(u); seen.add(u)
        return dedup

    def _httpx_hooks(self) -> Dict[str, List[Callable]]:
        async def on_request(request: httpx.Request):
            try:
                request.extensions["ts"] = time.monotonic()
                logger.debug(
                    "[httpx:req] %s %s headers=%s",
                    request.method, request.url, _redact_headers(dict(request.headers))
                )
                # JSON 바디 길이만 로깅 (직접 접근 안 되면 생략)
                try:
                    if request.headers.get("content-type","").startswith("application/json") and request.content:
                        logger.debug("[httpx:req-body] %s bytes", len(request.content))
                except Exception:
                    pass
            except Exception:
                pass

        async def on_response(response: httpx.Response):
            try:
                start = response.request.extensions.get("ts")
                dur_ms = f"{(time.monotonic()-start)*1000:.1f}ms" if start else "n/a"
                logger.debug(
                    "[httpx:res] %s %s -> %s ctype=%s dur=%s len=%s",
                    response.request.method, response.request.url,
                    response.status_code,
                    response.headers.get("content-type"),
                    dur_ms,
                    len(response.content) if response.content else 0
                )
                if response.status_code >= 400:
                    logger.debug("[httpx:res-body] %s", _preview(response.text, 500))
            except Exception:
                pass

        return {"request": [on_request], "response": [on_response]}

    async def _preflight_check(self) -> List[str]:
        candidates = self._guess_openapi_candidates(self.mcp_http_url)
        logger.info("[MCPHttpAgent] Preflight base=%s candidates=%s", self.mcp_http_url, candidates)

        last_err: Optional[str] = None
        headers = {"Accept": "application/json"}

        for url in candidates:
            try:
                async with httpx.AsyncClient(timeout=15.0, follow_redirects=True,
                                             event_hooks=self._httpx_hooks()) as client:
                    r = await client.get(url, headers=headers)
                    r.raise_for_status()

                    try:
                        spec = r.json()
                    except json.JSONDecodeError:
                        body_preview = _preview(r.text or "", 300)
                        ctype = r.headers.get("content-type", "")
                        msg = f"OpenAPI JSON decode 실패 (url={url}, ctype={ctype}, body[:300]={body_preview!r})"
                        logger.error("[MCPHttpAgent] %s", msg)
                        last_err = msg
                        continue

                    if not isinstance(spec, dict) or "openapi" not in spec:
                        last_err = f"유효한 OpenAPI가 아님 (url={url})"
                        logger.error("[MCPHttpAgent] %s", last_err)
                        continue

                    # 서버 힌트/버전 로그
                    try:
                        servers = spec.get("servers") or []
                        logger.info("[MCPHttpAgent] OpenAPI servers=%s", servers)
                        logger.info("[MCPHttpAgent] OpenAPI version=%s", spec.get("openapi"))
                    except Exception:
                        pass

                    # 툴 수집
                    paths: Dict[str, Any] = spec.get("paths") or {}
                    tool_names: List[str] = []
                    for pth, methods in paths.items():
                        if not isinstance(methods, dict):
                            continue
                        if pth.startswith("/mcp-tools/"):
                            for _, op in methods.items():
                                if isinstance(op, dict) and op.get("operationId"):
                                    tool_names.append(op["operationId"])

                    logger.info("[MCPHttpAgent] OpenAPI OK @ %s, tools: %s",
                                url, ", ".join(sorted(tool_names)) if tool_names else "(none)")
                    return tool_names

            except httpx.HTTPError as e:
                msg = f"{type(e).__name__} {e}"
                logger.error("[MCPHttpAgent] OpenAPI 프리플라이트 실패 (url=%s): %s", url, msg)
                last_err = msg

        raise RuntimeError(
            f"OpenAPI 프리플라이트 실패. base={self.mcp_http_url}, tried={candidates}, last_err={last_err}"
        )

    # ---------- 엔트리 ----------

    async def execute_recommendation(
        self,
        user_id: int,
        device_id: int,
        device_type: Optional[str] = None
    ) -> Dict[str, Any]:
        logger.info("######### MCP http agent 실행 #########")
        logger.info("[MCPHttpAgent] Messages URL resolved to: %s/api.anthropic.com/v1/messages", self.api_base)
        logger.info("[MCPHttpAgent] MCP base url => %s", self.mcp_http_url)

        # 1) OpenAPI 프리플라이트 (실패해도 계속 진행)
        try:
            allowed_tools = await self._preflight_check()
            logger.info("[MCPHttpAgent] 프리플라이트 체크 성공: %s", allowed_tools)
        except Exception as e:
            logger.warning("[MCPHttpAgent] 프리플라이트 체크 실패, 계속 진행: %s", e)
            allowed_tools = None

        # 2) Anthropic/GMS 요청
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "mcp-client-2025-04-04",
            "content-type": "application/json",
            "accept": "application/json",
        }

        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)
        
        request_body = {
            "model": self.model,
            "max_tokens": 4096,
            "messages": [{"role": "user", "content": prompt}],
            "mcp_servers": [{
                "type": "url",
                "url": "https://j13a201a.p.ssafy.io/ai/mcp",
                "name": "wattsup-ai-server",
                "tool_configuration": {
                    "enabled": True,
                    "allowed_tools": allowed_tools or [
                        "get_user_device_info_mongo",
                        "get_products_from_mysql", 
                        "store_products_to_redis",
                        "find_similar_devices_vector",
                        "run_inference_models",
                        "select_best_recommendation",
                        "get_final_recommendation",
                    ],
                },
            }] if allowed_tools is not None else [],
        }

        # 요청 바디/헤더 로그(민감정보 제거)
        logger.debug("[MCPHttpAgent] POST body (redacted) => %s",
                     json.dumps(_redact_request_body(request_body), ensure_ascii=False))
        logger.debug("[MCPHttpAgent] POST headers => %s", _redact_headers(headers))

        try:
            async with httpx.AsyncClient(timeout=120.0, follow_redirects=True,
                                         event_hooks=self._httpx_hooks()) as client:
                t0 = time.monotonic()
                resp = await client.post(
                    f"{self.api_base}/api.anthropic.com/v1/messages",
                    headers=headers,
                    json=request_body,
                )
                dt = (time.monotonic() - t0) * 1000
                logger.info("[MCPHttpAgent] Anthropic POST status=%s dt=%.1fms", resp.status_code, dt)
                resp.raise_for_status()
                _ = resp.json()  # 필요 시 디버그

        except (httpx.ConnectError, httpx.ConnectTimeout, httpx.ReadTimeout, httpx.NetworkError) as e:
            # 네트워크/타임아웃 → 연결 오류
            raise MCPConnectionError(f"Anthropic/MCP 연결 실패: {e}") from e

        except httpx.HTTPStatusError as e:
            # 4xx/5xx → 프로토콜/상태 오류
            status = e.response.status_code
            text = e.response.text
            req_id = None
            try:
                j = e.response.json()
                req_id = j.get("error", {}).get("request_id") or j.get("request_id")
            except Exception:
                pass
            logger.error("[Remote MCP] HTTP %s POST %s request_id=%s\nResponse: %s",
                         status, e.request.url, req_id, _preview(text, 800))
            raise MCPProtocolError(f"Anthropic/MCP HTTP 상태 오류: {status}") from e

        except httpx.InvalidURL as e:
            raise MCPProtocolError(f"Anthropic/MCP URL 오류: {e}") from e

        except httpx.HTTPError as e:
            # 그 외 httpx 에러 → 프로토콜 범주
            raise MCPProtocolError(f"Anthropic/MCP HTTP 호출 오류: {e}") from e

        except json.JSONDecodeError as e:
            # 응답 JSON 파싱 실패
            raise MCPResponseError(f"Anthropic/MCP 응답 JSON 파싱 실패: {e}") from e

        # 4) 최종 결과 (Redis)
        from app.databases.database import db_manager
        rc = db_manager.redis
        if rc:
            data = rc.get("mcp:final_recommendation")
            if data:
                try:
                    return json.loads(
                        data if isinstance(data, str) else data.decode("utf-8", "ignore")
                    )
                except Exception:
                    logger.warning("최종 추천 Redis JSON 파싱 실패 (len=%s)", len(data) if hasattr(data, "__len__") else "n/a")

        return {"productId": "default_001", "score": 0.5, "rationale": "추천 생성 완료(로컬 fallback)"}

    # ---------- 프롬프트 ----------

    def _create_recommendation_prompt(
        self,
        user_id: int,
        device_id: int,
        device_type: Optional[str]
    ) -> str:
        prompt = f"""
사용자 ID {user_id}의 디바이스 ID {device_id}에 대한 새로운 제품을 추천해주세요.

다음 단계를 순서대로 수행하세요:
1) get_user_device_info_mongo: 사용자 기기 정보를 조회
2) get_products_from_mysql: 제품 데이터를 가져오기
3) store_products_to_redis: 제품 벡터를 저장
4) find_similar_devices_vector: 유사 기기 3개 검색
5) run_inference_models: 각 기기의 효율 예측
6) select_best_recommendation: 최적 제품 선택
7) get_final_recommendation: 최종 결과 JSON 반환
""".strip()
        if device_type:
            prompt += f"\n디바이스 타입 힌트: {device_type}"
        logger.debug("[MCPHttpAgent] prompt_len=%s", len(prompt))
        return prompt


mcp_agent = MCPHttpAgent()
