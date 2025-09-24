# app/services/mcp_http_agent.py

import json
import logging
import httpx
from pydantic.types import SecretStr
from typing import Any, Dict, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)

def _secret_to_str(v) -> str:
    if isinstance(v, SecretStr):
        return v.get_secret_value() or ""
    return "" if v is None else str(v)

class MCPHttpAgent:
    def __init__(self):
        # 게이트웨이(프록시) 베이스 URL (예: https://gms.ssafy.io/gmsapi)
        self.api_base = _secret_to_str(settings.mcp_api_base).rstrip("/")
        # Anthropic 키/모델
        self.api_key = _secret_to_str(settings.mcp_api_key)
        self.model = _secret_to_str(settings.mcp_model)
        # 외부에서 접근 가능한 fastapi-mcp HTTP 서버 베이스 (예: https://j13a201a.p.ssafy.io/mcp)
        self.mcp_http_url = (
            _secret_to_str(getattr(settings, "mcp_http_server_url", "")) or
            "https://j13a201a.p.ssafy.io/mcp"
        ).rstrip("/")

    async def _preflight_check(self) -> None:
        """
        fastapi-mcp가 노출한 MCP OpenAPI 스키마가 살아있는지 확인.
        /mcp/openapi.json 가 200이고, 여기에 /mcp-tools/* 경로들이 포함되는지 가볍게 검증.
        """
        url = f"{self.mcp_http_url}/openapi.json"
        async with httpx.AsyncClient(timeout=10.0, verify=True) as client:
            r = await client.get(url)
            r.raise_for_status()
            data = r.json()
            paths: Dict[str, Any] = data.get("paths") or {}
            # 기대하는 MCP 툴들이 스키마에 들어있는지 확인
            expected = [
                "/mcp-tools/get_user_device_info_mongo",
                "/mcp-tools/get_products_from_mysql",
                "/mcp-tools/store_products_to_redis",
                "/mcp-tools/find_similar_devices_vector",
                "/mcp-tools/run_inference_models",
                "/mcp-tools/select_best_recommendation",
                "/mcp-tools/get_final_recommendation",
            ]
            present = [p for p in expected if p in paths]
            logger.info("[MCPHttpAgent] openapi.json OK (found %d/%d tool paths)", len(present), len(expected))
            if not present:
                logger.warning("[MCPHttpAgent] MCP 스키마에 /mcp-tools/* 경로가 보이지 않습니다. "
                               "router include 순서 또는 mount_http 위치를 확인하세요.")

    async def execute_recommendation(
        self,
        user_id: int,
        device_id: int,
        device_type: Optional[str] = None
    ) -> Dict[str, Any]:
        logger.info("######### MCP http agent 실행 #########")
        msgs_url = f"{self.api_base}/api.anthropic.com/v1/messages"
        logger.info("[MCPHttpAgent] Messages URL resolved to: %s", msgs_url)

        # MCP 서버 접근성 먼저 확인
        await self._preflight_check()

        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)

        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "mcp-client-2025-04-04",
            "content-type": "application/json",
            "accept": "application/json",
        }

        body = {
            "model": self.model,
            "max_tokens": 4096,
            "messages": [{"role": "user", "content": prompt}],
            "mcp_servers": [{
                "type": "http",                 # <-- 중요
                "url": self.mcp_http_url,       # ex) https://j13a201a.p.ssafy.io/mcp
                "name": "wattsup-ai-server",
                "tool_configuration": {
                    "enabled": True,            # <-- 불리언
                    "allowed_tools": [
                        "get_user_device_info_mongo",
                        "get_products_from_mysql",
                        "store_products_to_redis",
                        "find_similar_devices_vector",
                        "run_inference_models",
                        "select_best_recommendation",
                        "get_final_recommendation"
                    ]
                }
            }],
        }

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                resp = await client.post(msgs_url, headers=headers, json=body)
                resp.raise_for_status()
                result = resp.json()

            # tool_use 항목은 게이트웨이가 실제로 MCP로 호출/결과를 오케스트레이션함. 우리는 로그만 확인.
            for item in (result.get("content") or []):
                if item.get("type") == "tool_use":
                    logger.info("[MCP tool_use] name=%s input=%s", item.get("name"), item.get("input"))

        except httpx.HTTPStatusError as e:
            logger.error("[Remote MCP] HTTP %s POST %s\nResponse: %s",
                         e.response.status_code, e.request.url, e.response.text)
            raise

        # 최종 결과는 툴이 Redis에 쓴 값을 조회
        from app.databases.database import db_manager
        rc = db_manager.redis
        if rc:
            data = rc.get("mcp:final_recommendation")
            if data:
                try:
                    return json.loads(data if isinstance(data, str) else data.decode("utf-8", "ignore"))
                except Exception:
                    logger.warning("최종 추천 Redis JSON 파싱 실패")

        # fallback
        return {"productId": "default_001", "score": 0.5, "rationale": "추천 생성 완료(로컬 fallback)"}

    def _create_recommendation_prompt(
        self, user_id: int, device_id: int, device_type: Optional[str]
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
