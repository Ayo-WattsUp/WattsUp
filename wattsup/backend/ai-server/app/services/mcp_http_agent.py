# app/services/mcp_http_agent.py

import json
import logging
import httpx
import inspect
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

from pydantic.types import SecretStr
from app.core.config import settings

logger = logging.getLogger(__name__)


def _secret_to_str(v) -> str:
    if isinstance(v, SecretStr):
        return v.get_secret_value() or ""
    return "" if v is None else str(v)


class MCPHttpAgent:
    def __init__(self):
        self.api_key = _secret_to_str(settings.mcp_api_key)
        self.model = _secret_to_str(settings.mcp_model)
        # 게이트웨이(프록시) 베이스 (예: https://gms.ssafy.io/gmsapi)
        self.api_base = _secret_to_str(settings.mcp_api_base).rstrip("/")
        # 외부에서 접근 가능한 FastAPI(MCP HTTP) 베이스 (예: https://j13a201a.p.ssafy.io/mcp)
        self.mcp_http_url = (
            _secret_to_str(getattr(settings, "mcp_http_server_url", "")) or
            "http://localhost:8000"
        ).rstrip("/")

    # ---------- 유틸 ----------

    @staticmethod
    def _guess_openapi_candidates(base_url: str) -> List[str]:
        """
        리버스 프록시 아래('/mcp')와 루트('/')" 두 경우를 모두 시도.
        """
        cand = []

        # 1) base_url 자체가 서브패스(예: .../mcp)면 그 아래 openapi 먼저 시도
        parsed = urlparse(base_url)
        path = parsed.path or ""
        if path and path != "/":
            cand.append(f"{base_url}/openapi.json")

            # 동일 도메인 루트도 fallback
            root_base = f"{parsed.scheme}://{parsed.netloc}"
            cand.append(f"{root_base}/openapi.json")
        else:
            # 2) 그냥 루트 베이스인 경우
            cand.append(f"{base_url}/openapi.json")

        # 중복 제거
        dedup = []
        for u in cand:
            if u not in dedup:
                dedup.append(u)
        return dedup

    async def _preflight_check(self) -> List[str]:
        """
        - OpenAPI JSON을 받아 /mcp-tools/* 경로의 operationId를 수집
        - JSON 파싱 실패/HTML 수신 등의 상황을 친절히 로깅
        """
        candidates = self._guess_openapi_candidates(self.mcp_http_url)
        last_err: Optional[str] = None

        headers = {"Accept": "application/json"}

        for url in candidates:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    r = await client.get(url, headers=headers)
                    r.raise_for_status()

                    # JSON 파싱 시도
                    try:
                        spec = r.json()
                    except json.JSONDecodeError:
                        body_preview = (r.text or "")[:200]
                        ctype = r.headers.get("content-type", "")
                        msg = f"OpenAPI 응답이 JSON이 아닙니다 (url={url}, content-type={ctype}, body[:200]={body_preview!r})"
                        logger.error("[MCPHttpAgent] %s", msg)
                        last_err = msg
                        continue

                    # 툴 수집
                    paths: Dict[str, Any] = spec.get("paths") or {}
                    tool_names: List[str] = []
                    for p, methods in paths.items():
                        if not isinstance(methods, dict):
                            continue
                        if p.startswith("/mcp-tools/"):
                            for verb, op in methods.items():
                                if isinstance(op, dict):
                                    op_id = op.get("operationId")
                                    if op_id:
                                        tool_names.append(op_id)

                    logger.info(
                        "[MCPHttpAgent] OpenAPI OK @ %s, tools: %s",
                        url,
                        ", ".join(sorted(tool_names)) if tool_names else "(none)"
                    )
                    return tool_names
            except httpx.HTTPError as e:
                msg = f"{type(e).__name__} {e}"
                logger.error("[MCPHttpAgent] OpenAPI 프리플라이트 실패 (url=%s): %s", url, msg)
                last_err = msg

        # 모두 실패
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
        logger.info(
            "[MCPHttpAgent] Messages URL resolved to: %s/api.anthropic.com/v1/messages",
            self.api_base,
        )

        # 1) OpenAPI 프리플라이트 (툴 목록 수집)
        allowed_tools = await self._preflight_check()

        # 2) Anthropic/GMS 헤더 & 요청 본문
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "mcp-client-2025-04-04",
            "content-type": "application/json",
            "accept": "application/json",
        }

        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)

        # 중요: MCP HTTP는 'type': 'url', 'url': <공개 베이스> (ex. https://.../mcp)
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
                        # fallback 허용(혹시 openapi에서 못 읽어왔을 때)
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

        # 3) 호출
        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                resp = await client.post(
                    f"{self.api_base}/api.anthropic.com/v1/messages",
                    headers=headers,
                    json=request_body,
                )
                resp.raise_for_status()
                _ = resp.json()  # 필요 시 디버그용으로 확인 가능

        except httpx.HTTPStatusError as e:
            status = e.response.status_code
            text = e.response.text
            logger.error(
                "[Remote MCP] HTTP %s POST %s\nResponse: %s",
                status, e.request.url, text
            )
            raise

        # 4) 최종 결과는 Redis에서 꺼냄 (mcp_tools 파이프라인이 저장)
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
                    logger.warning("최종 추천 Redis JSON 파싱 실패")

        # fallback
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
"""
        if device_type:
            prompt += f"\n디바이스 타입 힌트: {device_type}"
        return prompt


mcp_agent = MCPHttpAgent()
