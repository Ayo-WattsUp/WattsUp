# app/services/mcp_http_agent.py

import json
import logging
import httpx
import inspect
import time
import math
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

def _enable_httpx_debug_if_needed():
    debug_flag = getattr(settings, "mcp_http_debug", None)
    if str(debug_flag).lower() in ("1", "true", "yes", "on"):
        logging.getLogger("httpx").setLevel(logging.DEBUG)
        logging.getLogger("httpcore").setLevel(logging.DEBUG)

class MCPHttpAgent:
    def __init__(self):
        self.api_key = _secret_to_str(settings.mcp_api_key)
        self.model = _secret_to_str(settings.mcp_model)
        self.api_base = _secret_to_str(settings.mcp_api_base).rstrip("/")
        self.mcp_http_url = ("https://j13a201a.p.ssafy.io/ai/mcp").rstrip("/")
        _enable_httpx_debug_if_needed()
        logger.info("[MCPHttpAgent]init api_base=%s mcp_http_url=%s model=%s",
                    self.api_base, self.mcp_http_url, self.model or "<none>")

    @staticmethod
    def _guess_openapi_candidates(base_url: str) -> List[str]:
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
        seen, dedup = set(), []
        for u in cand:
            if u not in seen:
                dedup.append(u); seen.add(u)
        return dedup

    def _httpx_hooks(self) -> Dict[str, List[Callable]]:
        async def on_request(request: httpx.Request):
            try:
                request.extensions["ts"] = time.monotonic()
                logger.debug("[httpx:req] %s %s", request.method, request.url)
            except Exception:
                pass
        async def on_response(response: httpx.Response):
            try:
                start = response.request.extensions.get("ts")
                dur_ms = f"{(time.monotonic()-start)*1000:.1f}ms" if start else "n/a"
                logger.debug("[httpx:res] %s %s -> %s dur=%s",
                             response.request.method, response.request.url,
                             response.status_code, dur_ms)
                if response.status_code >= 400:
                    logger.debug("[httpx:res-body] %s", _preview(response.text, 500))
            except Exception:
                pass
        return {"request": [on_request], "response": [on_response]}

    async def _preflight_check(self, timeout_s: Optional[float]) -> Optional[List[str]]:
        """
        OpenAPI 프리플라이트. 시간이 촉박하면 건너뜀.
        """
        # 남은 시간이 넉넉하지 않으면 스킵
        if timeout_s is not None and timeout_s <= 2.0:
            logger.info("[MCPHttpAgent] preflight skipped due to small timeout budget=%.2fs", timeout_s)
            return None

        candidates = self._guess_openapi_candidates(self.mcp_http_url)
        logger.info("[MCPHttpAgent] Preflight base=%s candidates=%s", self.mcp_http_url, candidates)

        # 프리플라이트 자체 타임아웃 (전체 예산의 절반/최대 2.5초)
        pf_timeout = 1 if timeout_s is None else max(1.0, min(2.5, timeout_s * 0.5))
        headers = {"Accept": "application/json"}

        last_err: Optional[str] = None
        for url in candidates:
            try:
                async with httpx.AsyncClient(timeout=httpx.Timeout(pf_timeout), follow_redirects=True,
                                             event_hooks=self._httpx_hooks()) as client:
                    r = await client.get(url, headers=headers)
                    r.raise_for_status()
                    spec = r.json()
                    if not isinstance(spec, dict) or "openapi" not in spec:
                        last_err = f"유효한 OpenAPI가 아님 (url={url})"
                        continue

                    paths: Dict[str, Any] = spec.get("paths") or {}
                    tool_names: List[str] = []
                    for pth, methods in paths.items():
                        if not isinstance(methods, dict):
                            continue
                        if pth.startswith("/mcp-tools/"):
                            for _, op in methods.items():
                                if isinstance(op, dict) and op.get("operationId"):
                                    tool_names.append(op["operationId"])

                    return tool_names
            except (httpx.TimeoutException, httpx.ConnectError, httpx.NetworkError) as e:
                last_err = f"{type(e).__name__} {e}"
                logger.warning("[MCPHttpAgent] Preflight 실패(url=%s): %s", url, last_err)
                continue
            except Exception as e:
                last_err = str(e)
                logger.warning("[MCPHttpAgent] Preflight 예외(url=%s): %s", url, last_err)
                continue

        logger.warning("[MCPHttpAgent] Preflight 미통과: %s", last_err)
        return None

    async def execute_recommendation(
        self,
        user_id: int,
        device_id: int,
        device_type: Optional[str] = None,
        timeout_s: Optional[float] = None,
    ) -> Dict[str, Any]:
        """
        전체 호출을 timeout_s 예산 내에서 수행.
        """
        t_start = time.monotonic()
        def remaining() -> float:
            if timeout_s is None:
                return 30.0  # 안전 기본치 (엔드포인트에서 wait_for로 잘리는 구조)
            return max(0.2, timeout_s - (time.monotonic() - t_start))

        logger.info("######### MCP http agent 실행 #########")
        logger.info("[MCPHttpAgent] MCP base url => %s", self.mcp_http_url)

        # 1) Preflight (예산에 따라 시도/스킵)
        allowed_tools = None
        try:
            allowed_tools = await self._preflight_check(remaining())
        except Exception as e:
            logger.warning("[MCPHttpAgent] 프리플라이트 체크 실패, 계속 진행: %s", e)
            allowed_tools = None

        # 2) Anthropic/GMS 요청 (남은 예산으로 수행)
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "mcp-client-2025-04-04",
            "content-type": "application/json",
            "accept": "application/json",
        }

        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)

        # 예산이 너무 작다면 즉시 타임아웃 처리
        rem = remaining()
        if rem <= 0.25:
            raise MCPConnectionError(f"시간 예산 초과로 MCP 호출 불가(rem={rem:.2f}s)")

        request_body = {
            "model": self.model,
            "max_tokens": 4096,
            "messages": [{"role": "user", "content": prompt}],
            "mcp_servers": [{
                "type": "url",
                "url": self.mcp_http_url,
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
            }],
        }

        try:
            # 남은 시간을 httpx 타임아웃으로 그대로 사용
            # (connect/read/write 모두 동일 제한)
            async with httpx.AsyncClient(timeout=httpx.Timeout(rem), follow_redirects=True,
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
                _ = resp.json()  # 필요 시 사용

        except (httpx.TimeoutException, httpx.ConnectError, httpx.ReadTimeout, httpx.NetworkError) as e:
            # ✅ 네트워크/타임아웃 → MCPConnectionError
            raise MCPConnectionError(f"Anthropic/MCP 연결 실패: {e}") from e
        except httpx.HTTPStatusError as e:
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
            raise MCPProtocolError(f"Anthropic/MCP HTTP 상태 오류: {status}", status_code=status) from e
        except httpx.InvalidURL as e:
            raise MCPProtocolError(f"Anthropic/MCP URL 오류: {e}", status_code=None) from e
        except httpx.HTTPError as e:
            raise MCPProtocolError(f"Anthropic/MCP HTTP 호출 오류: {e}", status_code=None) from e

        # 3) 최종 결과 (Redis 경유)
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
                    logger.warning("최종 추천 Redis JSON 파싱 실패 (len=%s)",
                                   len(data) if hasattr(data, "__len__") else "n/a")

        # 서버가 아무것도 주지 않았다면 안전 폴백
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
