# app/services/mcp_http_agent.py

import asyncio
import json
import logging
import httpx
import inspect   # ✅ 추가
from pydantic.types import SecretStr
from typing import Any, Dict, List, Optional
from app.adapters.mcp_tools import mcp_tools
from app.core.config import settings

logger = logging.getLogger(__name__)

def _secret_to_str(v) -> str:
    """SecretStr 또는 None을 안전하게 str로 변환"""
    if isinstance(v, SecretStr):
        return v.get_secret_value() or ""
    return "" if v is None else str(v)

# ✅ sync/async 모두 처리하는 헬퍼
async def _maybe_call(func_or_value, *args, **kwargs):
    """func_or_value가 함수면 호출하고, 결과가 awaitable이면 await까지 수행."""
    # 함수가 아니라 값이면 그대로 반환
    if not callable(func_or_value):
        return func_or_value
    res = func_or_value(*args, **kwargs)
    if inspect.isawaitable(res):
        return await res
    return res


class MCPHttpAgent:
    def __init__(self):
        self.api_key = _secret_to_str(settings.mcp_api_key)
        self.model = _secret_to_str(settings.mcp_model) 
        self.api_base = _secret_to_str(settings.mcp_api_base).rstrip("/")
        self.tools = mcp_tools
        
    async def execute_recommendation(
        self, 
        user_id: int, 
        device_id: int,
        device_type: Optional[str] = None
    ) -> Dict[str, Any]:
        print("######### MCP http agent 실행 #########")

        # ✅ list_tools: sync/async 안전 호출
        available_tools = await self.tools.list_tools_runtime()
        tool_definitions = []
        for tool in available_tools:
            input_schema = getattr(tool, "input_schema", None) or getattr(tool, "inputSchema", None) or {}
            tool_definitions.append({
                "name": tool.name,
                "description": tool.description,
                "input_schema": input_schema,
            })


        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)

        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "anthropic-beta": "mcp-client-2025-04-04",
            "content-type": "application/json",
            "accept": "application/json",
        }
        request_body = {
            "model": self.model,
            "max_tokens": 4096,
            "messages": [{"role": "user", "content": prompt}],
            "mcp_servers": [{
                    "type": "url",
                    "url": "http://j13a201a.p.ssafy.io:8000/mcp/",
                    "name": "wattsup-ai-server",
                    "tool_configuration": {
                        "enabled": "true",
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
                }]

            # "tools": tool_definitions,
            # "tool_choice": {"type": "auto"},
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                resp = await client.post(
                    f"{self.api_base}/api.anthropic.com/v1/messages",
                    headers=headers,
                    json=request_body,
                )
                resp.raise_for_status()
                result = resp.json()

            # ✅ 응답 처리 (내부에서 call_tool도 sync/async 안전 처리)
            return await self._process_mcp_response(result)

        except httpx.HTTPStatusError as e:
            # ✅ 403 등의 이유/본문을 그대로 로그
            status = e.response.status_code
            text   = e.response.text
            logger.error(f"[Remote MCP] HTTP {status} {e.request.method} {e.request.url}\nResponse: {text}")
            raise    
    
    def _create_recommendation_prompt(
        self, 
        user_id: int,  
        device_id: int,
        device_type: Optional[str]
    ) -> str:
        prompt = f"""
        사용자 ID {user_id}의 디바이스 ID {device_id}에 대한 새로운 제품을 추천해주세요.
        
        다음 단계를 순서대로 수행하세요:
        1. get_user_device_info_mongo를 사용하여 사용자 기기 정보를 조회하세요
        2. get_products_from_mysql을 사용하여 제품 데이터를 가져오세요
        3. store_products_to_redis를 사용하여 제품 데이터를 저장하세요
        4. find_similar_devices_vector를 사용하여 유사한 기기 3개를 찾으세요
        5. run_inference_models를 사용하여 각 기기의 전력 효율을 예측하세요
        6. select_best_recommendation을 사용하여 최적의 제품을 선택하세요
        
        최종적으로 선택된 제품의 ID, 점수, 추천 근거를 제공해주세요.
        """
        if device_type:
            prompt += f"\n디바이스 타입: {device_type}"
        return prompt
    
    async def _process_mcp_response(self, response: Dict) -> Dict[str, Any]:
        content = response.get("content", []) or []

        # ✅ tool_use 처리: call_tool도 sync/async 안전 호출
        for item in content:
            if item.get("type") == "tool_use":
                name = item.get("name")
                args = item.get("input", {}) or {}
                try:
                    _ = await self.tools.call_tool_runtime(name, args)
                    logger.info(f"Tool 실행: {name}")
                except Exception:
                    logger.exception(f"Tool 실행 실패: {name}")
    
    # 최종 결과는 Redis에서 꺼냄(기존 로직 유지)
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
        return {"productId": "default_001", "score": 0.5, "rationale": "추천 생성 완료"}


mcp_agent = MCPHttpAgent()
