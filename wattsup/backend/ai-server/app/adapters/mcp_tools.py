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
                types.Tool(
                    name="get_user_info",
                    description="사용자 정보를 데이터베이스에서 조회합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "user_id": {
                                "type": "string",
                                "description": "조회할 사용자 ID"
                            }
                        },
                        "required": ["user_id"]
                    }
                ),
                types.Tool(
                    name="get_product_info",
                    description="제품 정보를 데이터베이스에서 조회합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "product_id": {
                                "type": "string",
                                "description": "조회할 제품 ID "
                            },
                            "category": {
                                "type": "string",
                                "description": "조회할 제품 카테고리 (선택사항)"
                            }
                        }
                    }
                ),
                # types.Tool(
                #     name="get_feature_importance",
                #     description="사용자의 피쳐 중요도와 시점 중요도를 조회합니다",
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
                
                types.Tool(
                    name="filter_products_for_user",
                    description="사용자에게 적합한 제품을 필터링합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "user_id": {
                                "type": "string",
                                "description": "사용자 ID"
                            },
                            "n_products": {
                                "type": "integer",
                                "description": "반환할 제품 수 (기본값: 1)",
                                "default": 1
                            }
                        },
                        "required": ["user_id"]
                    }
                ),
                types.Tool(
                    name="predict_product_performance",
                    description="제품의 전력 소비와 에너지 효율을 예측합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "user_id": {
                                "type": "string",
                                "description": "사용자 ID"
                            },
                            "product_ids": {
                                "type": "array",
                                "items": {"type": "string"},
                                "description": "예측할 제품 ID 목록"
                            }
                        },
                        "required": ["user_id", "product_ids"]
                    }
                ),
                types.Tool(
                    name="save_recommendation_results",
                    description="추천 결과를 데이터베이스에 저장합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "user_id": {
                                "type": "string",
                                "description": "사용자 ID"
                            },
                            "recommendations": {
                                "type": "array",
                                "description": "추천 결과 목록"
                            },
                            "processing_time": {
                                "type": "number",
                                "description": "처리 시간 (초)"
                            }
                        },
                        "required": ["user_id", "recommendations", "processing_time"]
                    }
                ),
                types.Tool(
                    name="generate_recommendations_by_criteria",
                    description="기준(수명/전력효율/가격)에 따라 제품 추천 기준을 생성합니다",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "device_id": {
                                "type": "string",
                                "description": "디바이스 ID"
                            },
                            "price_range_percent": {
                                "type": "number",
                                "description": "가격 범위 (±% 범위)"
                            },
                            "custom_price_min": {
                                "type": "number",
                                "description": "사용자 정의 최소 가격"
                            },
                            "custom_price_max": {
                                "type": "number",
                                "description": "사용자 정의 최대 가격"
                            },
                            "criteria": {
                                "type": "string",
                                "enum": ["수명", "전력효율", "가격"],
                                "description": "추천 기준"
                            }
                        },
                        "required": ["device_id", "criteria"]
                    }
                )
            ]
        
        # Tool 실행 핸들러
        @self.server.call_tool()
        async def call_tool(name: str, arguments: Dict[str, Any]) -> List[types.TextContent]:
            try:
                if name == "get_user_info":
                    return await self._get_user_info(arguments)
                elif name == "get_product_info":
                    return await self._get_product_info(arguments)
                elif name == "get_feature_importance":
                    return await self._get_feature_importance(arguments)
                elif name == "filter_products_for_user":
                    return await self._filter_products_for_user(arguments)
                elif name == "predict_product_performance":
                    return await self._predict_product_performance(arguments)
                elif name == "save_recommendation_results":
                    return await self._save_recommendation_results(arguments)
                elif name == "generate_recommendations_by_criteria":
                    return await self._generate_recommendations_by_criteria(arguments)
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
    
    async def _get_user_info(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """사용자 정보 조회"""
        user_id = arguments.get("user_id")
        user_info = db_manager.get_user_info(user_id)
        
        if user_info:
            result = f"사용자 정보 조회 완료:\n"
            result += f"- 사용자 ID: {user_info['user_id']}\n"
            result += f"- 이름: {user_info['name']}\n"
            result += f"- 가족 구성원 수: {user_info['family_size']}\n"
            result += f"- 주택 유형: {user_info['house_type']}\n"
            result += f"- 지역: {user_info['region']}\n"
        else:
            result = f"사용자 ID {user_id}에 대한 정보를 찾을 수 없습니다."
        
        return [types.TextContent(type="text", text=result)]
    
    async def _get_product_info(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """제품 정보 조회"""
        product_id = arguments.get("product_id")
        category = arguments.get("category")
        
        products = db_manager.get_product_info(product_id, category)
        
        if products:
            result = f"제품 정보 조회 완료 ({len(products)}개):\n"
            for product in products:
                result += f"- 제품 ID: {product['product_id']}\n"
                result += f"- 이름: {product['name']}\n"
                result += f"- 카테고리: {product['category']}\n"
                result += f"- 브랜드: {product['brand']}\n"
                result += f"- 전력 소비: {product['power_consumption']}W\n"
                result += f"- 에너지 효율: {product['energy_efficiency']}%\n"
                result += f"- 가격: {product['price']:,}원\n\n"
        else:
            result = "제품 정보를 찾을 수 없습니다."
        
        return [types.TextContent(type="text", text=result)]
    
    async def _get_feature_importance(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """피쳐 중요도 조회"""
        user_id = arguments.get("user_id")
        features = db_manager.get_feature_importance(user_id)
        
        if features:
            result = f"사용자 {user_id}의 피쳐 중요도:\n"
            for feature in features:
                result += f"- {feature['feature_name']}: {feature['importance_score']:.3f}\n"
                result += f"  시점 중요도: {feature['time_importance']:.3f}\n"
        else:
            result = f"사용자 {user_id}의 피쳐 중요도 정보를 찾을 수 없습니다."
        
        return [types.TextContent(type="text", text=result)]
    
  
    
    async def _filter_products_for_user(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """사용자에게 적합한 제품 필터링"""
        user_id = arguments.get("user_id")
        n_products = arguments.get("n_products", 5)
        
        # 사용자 정보 조회
        user_info = db_manager.get_user_info(user_id)
        if not user_info:
            return [types.TextContent(type="text", text=f"사용자 {user_id} 정보를 찾을 수 없습니다.")]
        
        # 사용자 선호도 조회
        preferences = db_manager.get_user_preferences(user_id)
        
        # 모든 제품 조회
        all_products = db_manager.get_product_info()
        
        # 제품 필터링
        filtered_products = recommendation_model.filter_products(
            user_id, user_info, preferences, all_products, n_products
        )
        
        if filtered_products:
            result = f"사용자 {user_id}에게 추천할 제품 ({len(filtered_products)}개):\n"
            for i, product in enumerate(filtered_products, 1):
                result += f"{i}. {product['name']} ({product['brand']})\n"
                result += f"   - 카테고리: {product['category']}\n"
                result += f"   - 추천 점수: {product['recommendation_score']:.3f}\n"
                result += f"   - 가격: {product['price']:,}원\n\n"
        else:
            result = f"사용자 {user_id}에게 추천할 제품을 찾을 수 없습니다."
        
        return [types.TextContent(type="text", text=result)]
    
    async def _predict_product_performance(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """제품 성능 예측"""
        user_id = arguments.get("user_id")
        product_ids = arguments.get("product_ids", [])
        
        results = []
        for product_id in product_ids:
            # 제품 정보 조회
            products = db_manager.get_product_info(product_id)
            if not products:
                continue
            
            product = products[0]
            
            # 예측을 위한 피쳐 생성 (더미 데이터)
            features = {
                'active_power': product.get('power_consumption', 0),
                'voltage': 220.0,
                'current': product.get('power_consumption', 0) / 220.0,
                'power_factor': 0.9,
                'hour': datetime.now().hour,
                'day_of_week': datetime.now().weekday(),
                'month': datetime.now().month,
                'temperature': 20.0,
                'humidity': 50.0
            }
            
            # 모델 예측
            predicted_power, predicted_efficiency, feature_importance = power_model.predict(features)
            
            results.append({
                'product_id': product_id,
                'product_name': product['name'],
                'predicted_power': predicted_power,
                'predicted_efficiency': predicted_efficiency,
                'feature_importance': feature_importance
            })
        
        if results:
            result = f"제품 성능 예측 결과:\n"
            for res in results:
                result += f"- {res['product_name']} ({res['product_id']})\n"
                result += f"  예측 전력: {res['predicted_power']:.2f}W\n"
                result += f"  예측 효율: {res['predicted_efficiency']:.2f}%\n\n"
        else:
            result = "예측할 제품 정보를 찾을 수 없습니다."
        
        return [types.TextContent(type="text", text=result)]
    
    async def _save_recommendation_results(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """추천 결과 저장"""
        user_id = arguments.get("user_id")
        recommendations = arguments.get("recommendations", [])
        processing_time = arguments.get("processing_time", 0.0)
        
        try:
            db_manager.save_recommendation_result(user_id, recommendations, processing_time)
            result = f"추천 결과 저장 완료:\n"
            result += f"- 사용자 ID: {user_id}\n"
            result += f"- 추천 제품 수: {len(recommendations)}\n"
            result += f"- 처리 시간: {processing_time:.3f}초\n"
        except Exception as e:
            result = f"추천 결과 저장 실패: {str(e)}"
        
        return [types.TextContent(type="text", text=result)]
    
    async def _generate_recommendations_by_criteria(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """기준에 따른 제품 추천 후보군 생성"""
        device_id = arguments.get("device_id")
        price_range_percent = arguments.get("price_range_percent")
        custom_price_min = arguments.get("custom_price_min")
        custom_price_max = arguments.get("custom_price_max")
        criteria = arguments.get("criteria", "전력효율")
        
        try:
            # 디바이스 정보 조회 (실제로는 device_id로 사용자 정보를 찾아야 함)
            # 여기서는 더미 데이터 사용
            user_id = f"user_{device_id}"  # 실제로는 device_id로 user_id를 찾는 로직 필요
            
            # 사용자 정보 조회
            user_info = db_manager.get_user_info(user_id)
            if not user_info:
                return [types.TextContent(type="text", text=f"디바이스 {device_id}에 해당하는 사용자 정보를 찾을 수 없습니다.")]
            
            # 모든 제품 조회
            all_products = db_manager.get_product_info()
            if not all_products:
                return [types.TextContent(type="text", text="제품 정보를 찾을 수 없습니다.")]
            
            # 가격 필터링
            filtered_products = []
            for product in all_products:
                product_price = product.get('price', 0)
                
                # 가격 범위 필터링
                if custom_price_min is not None and product_price < custom_price_min:
                    continue
                if custom_price_max is not None and product_price > custom_price_max:
                    continue
                
                # ±% 범위 필터링 (기준 가격이 있다면)
                if price_range_percent is not None:
                    # 실제로는 기준 가격을 설정해야 함 (예: 사용자의 평균 구매 가격)
                    base_price = 500000  # 더미 기준 가격
                    min_price = base_price * (1 - price_range_percent / 100)
                    max_price = base_price * (1 + price_range_percent / 100)
                    
                    if not (min_price <= product_price <= max_price):
                        continue
                
                filtered_products.append(product)
            
            # 기준에 따른 정렬
            if criteria == "수명":
                # 수명 기준 정렬 (더미 로직 - 실제로는 수명 데이터 필요)
                filtered_products.sort(key=lambda x: x.get('energy_efficiency', 0), reverse=True)
                sort_reason = "에너지 효율성(수명과 상관관계) 기준"
            elif criteria == "전력효율":
                filtered_products.sort(key=lambda x: x.get('energy_efficiency', 0), reverse=True)
                sort_reason = "전력 효율성 기준"
            elif criteria == "가격":
                filtered_products.sort(key=lambda x: x.get('price', 0))
                sort_reason = "가격 기준"
            else:
                sort_reason = "기본 기준"
            
            # 상위 5개 제품 선택
            top_products = filtered_products[:5]
            
            if top_products:
                result = f"디바이스 {device_id}에 대한 추천 후보군 ({criteria} 기준):\n"
                result += f"정렬 기준: {sort_reason}\n"
                result += f"필터링된 제품 수: {len(filtered_products)}개\n\n"
                
                for i, product in enumerate(top_products, 1):
                    result += f"{i}. {product['name']} ({product['brand']})\n"
                    result += f"   - 제품 ID: {product['product_id']}\n"
                    result += f"   - 카테고리: {product['category']}\n"
                    result += f"   - 가격: {product['price']:,}원\n"
                    result += f"   - 전력 소비: {product['power_consumption']}W\n"
                    result += f"   - 에너지 효율: {product['energy_efficiency']}%\n\n"
                
                result += f"총 {len(top_products)}개의 추천 후보가 생성되었습니다."
            else:
                result = f"디바이스 {device_id}에 대한 추천 후보를 찾을 수 없습니다.\n"
                result += f"가격 범위나 다른 조건을 조정해보세요."
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"기준별 추천 생성 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"추천 생성 중 오류 발생: {str(e)}")]

# MCP 서버 인스턴스
mcp_tools = WattsUpMCPTools()
