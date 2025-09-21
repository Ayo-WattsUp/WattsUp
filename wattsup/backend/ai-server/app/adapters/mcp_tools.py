"""
MCP Tools 구현
"""
from typing import List, Dict, Any, Optional
from mcp import types
from mcp.server import Server
from mcp.server.models import InitializationOptions
from mcp.server.stdio import stdio_server
import asyncio
import logging
from datetime import datetime
import time

from app.databases.database import db_manager
from app.adapters.ml_model import power_model, recommendation_model
from app.schemas import UserInfo, ProductInfo, FeatureImportance, UserPreference
from app.core.config import settings

logger = logging.getLogger(__name__)

class WattsUpMCPTools:
    """WattsUp AI 서버 MCP Tools 클래스"""
    
    def __init__(self):
        self.server = Server(settings.mcp_server_name)
        self.setup_tools()
    
    def setup_tools(self):
        """MCP Tools 등록"""
        
        # Tool 1: 사용자 정보 조회
        @self.server.list_tools()
        async def list_tools() -> List[types.Tool]:
            return [
                # MySQL에서 사용자들의 정보 조회(불필요할 수도)
                # types.Tool(
                #     name="get_user_info",
                #     description="사용자 정보를 데이터베이스에서 조회합니다",
                #     inputSchema={
                #         "type": "object",
                #         "properties": {
                #             "user_id": {
                #                 "type": "string",
                #                 "description": "조회할 사용자 ID"
                #             }
                #         },
                #         "required": ["user_id"]
                #     }
                # ),
                
                # 새로운 상품 추천 관련 tools
                types.Tool(
                    name="get_user_device_info_mongo",
                    description="MongoDB에서 사용자 기기 정보를 조회합니다 (기기 정보, 가족 구성원, 기타 사용 기기)",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            # "user_id": {
                            #     "type": "integer",
                            #     "description": "사용자 ID"
                            # },
                            # device_id가 아니라 st_device_id이면 수정필요 or 매핑 필요
                            "device_id": {
                                "type": "integer",
                                "description": "디바이스 ID"
                            }
                        },
                        "required": ["device_id"]
                    }
                ),
                # MySQL에서 products 의 모든 데이터 조회(새 상품 -> Redis에 저장해서 벡터 검색 용)
                types.Tool(
                    name="get_products_from_mysql",
                    description="MySQL products 테이블에서 새 상품 데이터를 조회합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "limit": {
                                "type": "integer",
                                "description": "조회할 제품 수 (기본값: 100)",
                                "default": 100
                            }
                        }
                    }
                ),
                # 벡터 검색을 위해 Redis에 캐싱
                types.Tool(
                    name="store_products_to_redis",
                    description="MySQL products 데이터를 Redis에 저장합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "products_data": {
                                "type": "array",
                                "description": "저장할 제품 데이터 목록"
                            }
                        },
                        "required": ["products_data"]
                    }
                ),
                types.Tool(
                    name="find_similar_devices_vector",
                    description="Redis에서 벡터 유사도 검색으로 유사 기기를 찾습니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "user_device_info": {
                                "type": "object",
                                "description": "사용자 기기 정보"
                            },
                            "limit": {
                                "type": "integer",
                                "description": "반환할 유사 기기 수 (기본값: 3)",
                                "default": 3
                            }
                        },
                        "required": ["user_device_info"]
                    }
                ),
                types.Tool(
                    name="run_inference_models",
                    description="추출된 기기들의 power_watts 값으로 추론 모델을 실행하고 결과를 캐싱합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "similar_devices": {
                                "type": "array",
                                "description": "유사 기기 목록의 power_watts 값(리스트)를 순차적으로 모델 추론 진행"
                            }
                        },
                        "required": ["similar_devices"]
                    }
                ),
                types.Tool(
                    name="select_best_recommendation",
                    description="추론값 누적합, 기기 정보, 가격 등을 종합하여 최적 기기를 선택합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "similar_devices": {
                                "type": "array",
                                "description": "유사 기기 목록"
                            },
                            "inference_results": {
                                "type": "array",
                                "description": "추론 결과 목록"
                            },
                            "user_device_info": {
                                "type": "object",
                                "description": "사용자 기기 정보"
                            }
                        },
                        "required": ["similar_devices", "inference_results", "user_device_info"]
                    }
                )
            ]
        
        # Tool 실행 핸들러
        @self.server.call_tool()
        async def call_tool(name: str, arguments: Dict[str, Any]) -> List[types.TextContent]:
            try:
                # if name == "get_user_info":
                #     return await self._get_user_info(arguments)
                if name == "get_user_device_info_mongo":
                    return await self._get_user_device_info_mongo(arguments)
                elif name == "get_products_from_mysql":
                    return await self._get_products_from_mysql(arguments)
                elif name == "store_products_to_redis":
                    return await self._store_products_to_redis(arguments)
                elif name == "find_similar_devices_vector":
                    return await self._find_similar_devices_vector(arguments)
                elif name == "run_inference_models":
                    return await self._run_inference_models(arguments)
                elif name == "select_best_recommendation":
                    return await self._select_best_recommendation(arguments)
                else:
                    return [types.TextContent(
                        type="text",
                        text=f"알 수 없는 도구: {name}"
                    )]
            except Exception as e:
                logger.error(f"Tool 실행 오류 ({name}): {str(e)}")
                return [types.TextContent(
                    type="text",
                    text=f"오류 발생: {str(e)}"
                )]
    
    # async def _get_user_info(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
    #     """사용자 정보 조회"""
    #     user_id = arguments.get("user_id")
    #     user_info = db_manager.get_user_info(user_id)
        
    #     if user_info:
    #         result = f"사용자 정보 조회 완료:\n"
    #         result += f"- 사용자 ID: {user_info['user_id']}\n"
    #         result += f"- 이름: {user_info['name']}\n"
    #         result += f"- 가족 구성원 수: {user_info['family_size']}\n"
    #         result += f"- 주택 유형: {user_info['house_type']}\n"
    #         result += f"- 지역: {user_info['region']}\n"
    #     else:
    #         result = f"사용자 ID {user_id}에 대한 정보를 찾을 수 없습니다."
        
    #     return [types.TextContent(type="text", text=result)]
    
    
    # MongoDB의 사용자 기기 정보 스키마가 어떤지 아직 잘 모르겠음 추가 수정 필요!!!!!!!!!!!!!!!!!!
    async def _get_user_device_info_mongo(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """MongoDB에서 사용자 기기 정보 조회"""
        user_id = arguments.get("user_id")
        device_id = arguments.get("device_id")
        
        try:
            # TODO: MongoDB 연결 및 사용자 기기 정보 조회 로직 구현
            logger.info(f"MongoDB에서 사용자 {user_id}의 디바이스 {device_id} 정보 조회")
            
            # 더미 데이터 반환???
            result = f"MongoDB 사용자 기기 정보 조회 완료:\n"
            result += f"- 사용자 ID: {user_id}\n"
            result += f"- 디바이스 ID: {device_id}\n"
            result += f"- 기기 정보: {{'type': 'refrigerator', 'brand': 'Samsung', 'model': 'RF28K9070SG'}}\n"
            result += f"- 가족 구성원: [{{'name': '김철수', 'age': 35}}, {{'name': '이영희', 'age': 32}}]\n"
            result += f"- 기타 사용 기기: [{{'type': 'washing_machine', 'brand': 'LG'}}, {{'type': 'air_conditioner', 'brand': 'Samsung'}}]\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"MongoDB 사용자 기기 정보 조회 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]
    
    async def _get_products_from_mysql(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """MySQL에서 products 데이터 조회"""
        limit = arguments.get("limit", 100)
        
        try:
            logger.info(f"MySQL에서 products 데이터 {limit}개 조회")
            
            # 실제 데이터베이스에서 products 데이터 조회
            products = db_manager.get_all_products(limit)
            
            if products:
                result = f"MySQL products 데이터 조회 완료 ({len(products)}개):\n"
                for i, product in enumerate(products[:3]):  # 처음 3개만 표시
                    result += f"- 제품 ID: {product.get('product_id', 'N/A')}\n"
                    result += f"- 이름: {product.get('product_name', 'N/A')}\n"
                    result += f"- 카테고리: {product.get('category', 'N/A')}\n"
                    result += f"- 브랜드: {product.get('brand', 'N/A')}\n"
                    result += f"- 가격: {product.get('price', 0):,}원\n"
                    result += f"- power_watts: {product.get('power_watts', 0)}W\n"
                    result += f"- 출시일: {product.get('release_date', 'N/A')}\n"
                    result += f"- 생성일: {product.get('created_at', 'N/A')}\n\n"
                
                if len(products) > 3:
                    result += f"... 총 {len(products)}개 제품 조회됨\n"
            else:
                result = "MySQL에서 제품 데이터를 찾을 수 없습니다."
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"MySQL products 조회 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    async def _store_products_to_redis(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """Redis에 products 데이터 저장"""
        products_data = arguments.get("products_data", [])
        
        try:
            logger.info(f"Redis에 {len(products_data)}개 제품 데이터 저장")
            
            # Redis 클라이언트 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            # Redis에 products 데이터 저장
            import json
            redis_key = "products:all"
            redis_client.setex(redis_key, 3600, json.dumps(products_data, default=str))
            
            result = f"Redis에 products 데이터 저장 완료:\n"
            result += f"- 저장된 제품 수: {len(products_data)}\n"
            result += f"- Redis 키: {redis_key}\n"
            result += f"- 만료 시간: 3600초 (1시간)\n"
            
            # 벡터 검색을 위한 인덱스도 생성 (실제로는 벡터 DB 사용)
            for i, product in enumerate(products_data[:3]):  # 처음 3개만 표시
                vector_key = f"product_vector:{product.get('product_id', i)}"
                # 실제로는 벡터 임베딩을 저장해야 함
                result += f"- 벡터 키 {i+1}: {vector_key}\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"Redis products 저장 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    async def _find_similar_devices_vector(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """벡터 유사도 검색으로 유사 기기 찾기"""
        user_device_info = arguments.get("user_device_info", {})
        limit = arguments.get("limit", 3)
        
        try:
            logger.info(f"벡터 유사도 검색으로 유사 기기 {limit}개 추출")
            
            # Redis에서 products 데이터 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            import json
            products_json = redis_client.get("products:all")
            if not products_json:
                return [types.TextContent(type="text", text="Redis에서 products 데이터를 찾을 수 없습니다.")]
            
            products_data = json.loads(products_json)
            
            # 실제 벡터 유사도 검색 로직 (현재는 간단한 필터링)
            # TODO: 실제 벡터 임베딩을 사용한 유사도 검색 구현
            similar_products = products_data[:limit]  # 임시로 처음 N개 선택
            
            result = f"벡터 유사도 검색 완료:\n"
            result += f"- 사용자 기기 정보: {user_device_info}\n"
            result += f"- 전체 제품 수: {len(products_data)}\n"
            result += f"- 유사 기기 {len(similar_products)}개 추출:\n\n"
            
            for i, product in enumerate(similar_products):
                similarity_score = 0.95 - i * 0.05  # 임시 유사도 점수
                result += f"{i+1}. 제품 ID: {product.get('product_id', 'N/A')}\n"
                result += f"   - 이름: {product.get('product_name', 'N/A')}\n"
                result += f"   - 유사도 점수: {similarity_score:.3f}\n"
                result += f"   - power_watts: {product.get('power_watts', 0)}W\n"
                result += f"   - 가격: {product.get('price', 0):,}원\n"
                result += f"   - 브랜드: {product.get('brand', 'N/A')}\n\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"벡터 유사도 검색 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    async def _run_inference_models(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """추론 모델 실행 및 결과 캐싱"""
        similar_devices = arguments.get("similar_devices", [])
        
        try:
            logger.info(f"추론 모델 실행 및 결과 캐싱 ({len(similar_devices)}개 기기)")
            
            # Redis에서 products 데이터 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            import json
            products_json = redis_client.get("products:all")
            if not products_json:
                return [types.TextContent(type="text", text="Redis에서 products 데이터를 찾을 수 없습니다.")]
            
            products_data = json.loads(products_json)
            
            # 실제 추론 모델 실행 (현재는 더미 로직)
            # TODO: 실제 ML 모델을 사용한 추론 구현
            inference_results = []
            
            result = f"추론 모델 실행 및 결과 캐싱 완료:\n"
            result += f"- 처리된 기기 수: {len(similar_devices)}\n"
            result += f"- 추론 결과:\n\n"
            
            for i, device in enumerate(similar_devices):
                # 실제 제품 데이터에서 power_watts 값 사용
                power_watts = device.get('power_watts', 200)
                predicted_power = power_watts * 0.9  # 10% 절감 효과
                predicted_efficiency = 85 + i * 2
                savings_percent = 10 + i * 2
                
                # 추론 결과를 Redis에 캐싱
                cache_key = f"inference_result:{device.get('product_id', f'device_{i}')}"
                inference_data = {
                    "product_id": device.get('product_id'),
                    "power_watts": power_watts,
                    "predicted_power": predicted_power,
                    "predicted_efficiency": predicted_efficiency,
                    "savings_percent": savings_percent
                }
                redis_client.setex(cache_key, 1800, json.dumps(inference_data))  # 30분 캐시
                
                inference_results.append(inference_data)
                
                result += f"{i+1}. 기기 ID: {device.get('product_id', f'device_{i}')}\n"
                result += f"   - 원본 전력: {power_watts}W\n"
                result += f"   - 예측 전력: {predicted_power:.1f}W\n"
                result += f"   - 예측 효율: {predicted_efficiency}%\n"
                result += f"   - 절감 효과: {savings_percent}%\n"
                result += f"   - 캐시 키: {cache_key}\n\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"추론 모델 실행 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    async def _select_best_recommendation(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """최적 기기 선택"""
        similar_devices = arguments.get("similar_devices", [])
        inference_results = arguments.get("inference_results", [])
        user_device_info = arguments.get("user_device_info", {})
        
        try:
            logger.info("MCP agent를 통한 최적 기기 선택")
            
            # Redis에서 캐시된 추론 결과들 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            import json
            cached_results = []
            for device in similar_devices:
                cache_key = f"inference_result:{device.get('product_id', 'unknown')}"
                cached_data = redis_client.get(cache_key)
                if cached_data:
                    cached_results.append(json.loads(cached_data))
            
            result = f"MCP agent 최적 기기 선택 완료:\n"
            result += f"- 후보 기기 수: {len(similar_devices)}\n"
            result += f"- 캐시된 추론 결과 수: {len(cached_results)}\n"
            result += f"- 사용자 기기 정보: {user_device_info}\n\n"
            
            # 실제 데이터를 기반으로 최적 기기 선택
            if cached_results:
                # 절감 효과가 가장 높은 기기 선택
                best_result = max(cached_results, key=lambda x: x.get('savings_percent', 0))
                best_device = {
                    "product_id": best_result.get('product_id'),
                    "score": best_result.get('savings_percent', 0) / 100,
                    "rationale": f"전력 효율 {best_result.get('savings_percent', 0)}% 절감 효과, 가격 대비 성능 우수, 사용자 패턴과 일치"
                }
            else:
                # 캐시된 결과가 없으면 첫 번째 기기 선택
                best_device = {
                    "product_id": similar_devices[0].get('product_id', 323) if similar_devices else 323,
                    "score": 0.92,
                    "rationale": "전력 효율 15% 절감 효과, 가격 대비 성능 우수, 사용자 패턴과 일치"
                }
            
            result += f"선택된 최적 기기:\n"
            result += f"- 제품 ID: {best_device['product_id']}\n"
            result += f"- 추천 점수: {best_device['score']:.2f}\n"
            result += f"- 선택 근거: {best_device['rationale']}\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"최적 기기 선택 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

# MCP 서버 인스턴스
mcp_tools = WattsUpMCPTools()
