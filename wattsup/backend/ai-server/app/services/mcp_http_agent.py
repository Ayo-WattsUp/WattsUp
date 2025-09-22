# app/services/mcp_http_agent.py

import asyncio
import json
import logging
import httpx
from typing import Any, Dict, List, Optional
from app.adapters.mcp_tools import mcp_tools
from app.core.config import settings

logger = logging.getLogger(__name__)

class MCPHttpAgent:
    """
    Anthropic MCP API를 사용하는 HTTP Agent
    Claude가 자동으로 Tool 선택과 실행을 처리
    """
    
    def __init__(self):
        self.api_key = settings.mcp_api_key
        self.model = settings.mcp_model 
        self.api_base = settings.mcp_api_base 
        self.tools = mcp_tools
        
    async def execute_recommendation(
        self, 
        user_id: int, 
        device_id: int,
        device_type: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        MCP API를 통한 추천 생성
        Claude가 자동으로 필요한 tools를 선택하고 실행
        """
        
        print("######### MCP http agent 실행 #########")
        # MCP Tools 목록 가져오기
        available_tools = await self.tools.server.list_tools()
        tool_definitions = [
            {
                "name": tool.name,
                "description": tool.description,
                "inputSchema": tool.inputSchema
            }
            for tool in available_tools
        ]
        
        # 사용자 프롬프트 구성
        prompt = self._create_recommendation_prompt(user_id, device_id, device_type)
        
        # MCP API 호출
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
            "messages": [
                {
                    "role": "user", 
                    "content": prompt
                }
            ],
            "tools": tool_definitions,
            "tool_choice": {"type": "auto"}  # Claude가 자동으로 tool 선택
        }
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.api_base}/v1/messages",
                    headers=headers,
                    json=request_body,
                    timeout=60.0
                )
                
                if response.status_code != 200:
                    logger.error(f"MCP API 오류: {response.status_code} - {response.text}")
                    raise ValueError(f"MCP API 호출 실패: {response.status_code}")
                
                result = response.json()
                
                # Tool 실행 처리
                return await self._process_mcp_response(result)
                
        except Exception as e:
            logger.error(f"MCP HTTP Agent 오류: {str(e)}")
            raise
    
    def _create_recommendation_prompt(
        self, 
        user_id: int,  
        device_id: int,
        device_type: Optional[str]
    ) -> str:
        """추천 요청 프롬프트 생성"""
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
        """MCP API 응답 처리 및 Tool 실행"""
        
        content = response.get("content", [])
        
        # Tool 호출 처리
        for item in content:
            if item.get("type") == "tool_use":
                tool_name = item.get("name")
                tool_input = item.get("input", {})
                
                # 실제 Tool 실행
                result = await self.tools.server.call_tool(tool_name, tool_input)
                logger.info(f"Tool 실행: {tool_name} -> {result}")
        
        # 최종 추천 결과 추출
        final_result = self._extract_recommendation(content)
        
        return final_result
    
    def _extract_recommendation(self, content: List[Dict]) -> Dict[str, Any]:
        """응답에서 추천 결과 추출"""
        
        # Redis에서 최종 결과 가져오기
        from app.databases.database import db_manager
        redis_client = db_manager.redis
        
        if redis_client:
            final_data = redis_client.get("mcp:final_recommendation")
            if final_data:
                return json.loads(final_data)
        
        # 기본값
        return {
            "productId": "default_001",
            "score": 0.5,
            "rationale": "추천 생성 완료"
        }


# 싱글톤 인스턴스
mcp_agent = MCPHttpAgent()