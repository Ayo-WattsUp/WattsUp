# app/services/mcp_agent.py

from typing import Dict, Any
import json
import logging
from app.adapters.mcp_tools import mcp_tools
from app.databases.database import db_manager

logger = logging.getLogger(__name__)

class MCPAgent:
    """MCP Tools를 오케스트레이션하는 Agent"""
    
    def __init__(self):
        self.tools = mcp_tools
        self.redis_client = db_manager.redis
    
    async def execute_recommendation_chain(self, user_id: int, device_id: int) -> Dict[str, Any]:
        """
        추천을 위한 Tool 체인 자동 실행
        Agent가 각 Tool의 결과를 보고 다음 단계를 결정
        """
        try:
            # 1. 사용자 기기 정보 조회
            device_context = await self.tools._get_user_device_info_mongo({
                "device_id": device_id
            })
            
            # Redis에서 컨텍스트 가져오기
            context_key = f"mcp:temp:device_context:{device_id}"
            context_data = self.redis_client.get(context_key)
            if not context_data:
                raise ValueError("기기 컨텍스트를 찾을 수 없습니다")
            
            user_device_info = json.loads(context_data)
            
            # 2. 제품 데이터 조회 및 저장
            await self.tools._get_products_from_mysql({"limit": 100})
            await self.tools._store_products_to_redis({"products_data": []})
            
            # 3. 유사 기기 검색
            await self.tools._find_similar_devices_vector({
                "user_device_info": {
                    "type": user_device_info.get("metadata", {}).get("houseType"),
                    "power_watts": 200  # 현재 기기의 평균 소비 전력
                },
                "limit": 3
            })
            
            # 4. 추론 모델 실행
            await self.tools._run_inference_models({
                "similar_devices": []  # Redis에서 자동 로드
            })
            
            # 5. 최적 기기 선택
            await self.tools._select_best_recommendation({
                "similar_devices": [],
                "inference_results": [],
                "user_device_info": user_device_info
            })
            
            # 최종 결과 가져오기
            final_result = self.redis_client.get("mcp:final_recommendation")
            if final_result:
                return json.loads(final_result)
            else:
                raise ValueError("추천 결과를 생성할 수 없습니다")
                
        except Exception as e:
            logger.error(f"MCP Agent 실행 오류: {str(e)}")
            raise

mcp_agent = MCPAgent()