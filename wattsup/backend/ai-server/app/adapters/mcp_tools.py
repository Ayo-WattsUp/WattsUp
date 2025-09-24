"""
MCP Tools 구현
"""
from typing import List, Dict, Any, Optional
from mcp import types
from mcp.server import Server
from mcp.server.models import InitializationOptions
from mcp.server.stdio import stdio_server
import asyncio, time, json, copy, logging, pickle, os
from datetime import datetime
import numpy as np


from app.databases.database import db_manager
# from app.adapters.ml_model import power_model, recommendation_model
from app.schemas import UserInfo, ProductInfo
from app.core.config import settings
from app.adapters.window_orchestrator import WindowOrchestrator

from app.services.sliding_window_store import SlidingWindowStore, DailyPowerSample
from app.adapters.user_metadata_cache import user_metadata_cache
from app.adapters.feature_mapper import map_daily_inputs_to_features, appliance_slot_from_name
from sentence_transformers import SentenceTransformer  # VectorManager에 필요

logger = logging.getLogger(__name__)
class VectorManager:
    """벡터 임베딩 및 유사도 검색 관리 클래스"""
    
    def __init__(self):
        # 제품 정보를 벡터로 변환하기 위한 임베딩 모델
        self.embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
        self.window_orchestrator = WindowOrchestrator(window_days=14)

        self.feature_scaler = None
        self.target_scaler = None
        self.channel_scalers = None
        self._load_scalers(os.path.join(str(settings.model_path), "scalers.pkl"))    
    
    # === 스케일링 유틸 ===
    def _load_scalers(self, path: str) -> None:
        try:
            with open(path, "rb") as f:
                s = pickle.load(f)
            self.feature_scaler = s.get("feature_scaler")
            self.target_scaler  = s.get("target_scaler")
            self.channel_scalers = s.get("channel_scalers")  # dict or None
            logger.info("[MCP] scalers loaded: feature=%s, target=%s, by_channel=%s",
                        type(self.feature_scaler).__name__ if self.feature_scaler else None,
                        type(self.target_scaler).__name__ if self.target_scaler else None,
                        self.channel_scalers is not None)
        except Exception as e:
            logger.warning(f"[MCP] scaler load failed ({path}): {e}")

    def _scale_features(self, features: np.ndarray) -> np.ndarray:
        """
        features: (1, C, 14, 59) 또는 (1,1,14,59)
        학습 때와 동일하게 59D에 대해 표준화 적용
        """
        if self.feature_scaler is None:
            return features
        shp = features.shape
        X = features.reshape(-1, shp[-1])          # (*, 59)
        X = self.feature_scaler.transform(X)       # 표준화
        return X.reshape(shp)

    def _inverse_targets(self, y: np.ndarray, channel_idx: Optional[int]) -> np.ndarray:
        """
        y: (pred_len,) 또는 (1,1,pred_len)
        채널별 스케일러가 있으면 그걸, 없으면 target_scaler 사용
        """
        if y is None:
            return y
        y = np.asarray(y)
        flat = y.reshape(-1, 1)

        inv = flat
        try:
            if self.channel_scalers:
                sc = self.channel_scalers.get(channel_idx, None)  # 0..23
                if sc is None and self.target_scaler is not None:
                    sc = self.target_scaler
                if sc is not None:
                    inv = sc.inverse_transform(flat)
            elif self.target_scaler is not None:
                inv = self.target_scaler.inverse_transform(flat)
        except Exception as e:
            logger.warning(f"[MCP] inverse scaling failed; pass through. err={e}")
            inv = flat

        return inv.reshape(y.shape)
    def create_product_text(self, product: ProductInfo) -> str:
        """제품 정보를 텍스트로 변환하여 임베딩을 위한 입력 생성"""
        specs_text = " ".join([f"{k}:{v}" for k, v in product.specifications.items()])
        
        text = f"{product.category} {product.brand} {product.product_name} "
        text += f"power:{product.power_watts}W price:{product.price} "
        text += specs_text
        
        return text.strip()
    
    def create_embedding(self, text: str) -> np.ndarray:
        """텍스트를 벡터 임베딩으로 변환"""
        return self.embedding_model.encode(text)
    
    def calculate_similarity(self, vector1: np.ndarray, vector2: np.ndarray) -> float:
        """두 벡터 간의 코사인 유사도 계산"""
        return np.dot(vector1, vector2) / (np.linalg.norm(vector1) * np.linalg.norm(vector2))

vector_manager = VectorManager()


class WattsUpMCPTools:
    def __init__(self):
        self.server = Server(settings.mcp_server_name)
        self.window_orchestrator = WindowOrchestrator(window_days=14)

        # ✅ 런타임 접근자 보관용
        self._list_tools_fn = None
        self._call_tool_fn = None

        self.setup_tools()

    def setup_tools(self):
        """MCP Tools 등록"""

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
                ),
                types.Tool(
                    name = "get_final_recommendation",
                    description = "최종 추천 결과(json)를 반환합니다",
                    inputSchema = {
                        "type": "object",
                        "properties": {
                        },
                    }
                )
            ]
        
        self._list_tools_fn = list_tools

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
                elif name == "get_final_recommendation":
                    return await self._get_final_recommendation(arguments)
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

        self._call_tool_fn = call_tool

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
    
    async def list_tools_runtime(self) -> List[types.Tool]:
        return await self._list_tools_fn()

    async def call_tool_runtime(self, name: str, arguments: Dict[str, Any]) -> List[types.TextContent]:
        return await self._call_tool_fn(name, arguments)
    # MongoDB의 사용자 기기 정보 스키마가 어떤지 아직 잘 모르겠음 추가 수정 필요!!!!!!!!!!!!!!!!!!
    async def _get_user_device_info_mongo(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """캐시된 메타데이터와 슬라이딩 윈도우에서 사용자 기기 정보 조회"""
        device_id = arguments.get("device_id")
        
        try:
            # 1. 메타데이터 조회 (기존 캐시 활용)
            metadata = user_metadata_cache.get_by_device(str(device_id))
            if not metadata:
                return [types.TextContent(type="text", text=f"디바이스 {device_id}의 메타데이터를 찾을 수 없습니다.")]
            
            house_id = metadata.get("houseId")
            
            # 2. 슬라이딩 윈도우 데이터 조회 (기존 store 활용)
            window_ready = self.window_orchestrator.win_store.is_ready(str(device_id))
            window_size = self.window_orchestrator.win_store.window_size(str(device_id))
            window_samples = self.window_orchestrator.win_store.get_window(str(device_id))
            
            result = f"기기 정보 조회 완료:\n"
            result += f"- House ID: {house_id}\n"
            result += f"- Device ID: {device_id}\n"
            result += f"- 가전제품 수: {len(metadata.get('appliances', []))}\n"
            result += f"- 윈도우 준비 상태: {window_ready}\n"
            result += f"- 윈도우 크기: {window_size}일\n"
            
            if window_samples:
                result += f"- 최근 데이터: {window_samples[-1].day if window_samples else 'N/A'}\n"
                result += f"- 최근 일일 소비: {window_samples[-1].total_wh:.1f}Wh\n"
            
            # MCP 프로세스용 임시 저장
            redis_client = db_manager.redis
            if redis_client:
                temp_key = f"mcp:temp:device_context:{device_id}"
                context_data = {
                    "metadata": metadata,
                    "house_id": house_id,
                    "device_id": str(device_id),
                    "window_ready": window_ready,
                    "window_samples": [
                        {
                            "day": s.day,
                            "hourly_wh": s.hourly_wh,
                            "total_wh": s.total_wh
                        } for s in window_samples
                    ] if window_samples else []
                }
                redis_client.setex(temp_key, 600, json.dumps(context_data, default=str))
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"기기 정보 조회 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]
    
    async def _get_products_from_mysql(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """MySQL에서 products 데이터 조회 - 개선된 버전"""
        limit = arguments.get("limit", 100)
        
        try:
            logger.info(f"MySQL에서 products 데이터 {limit}개 조회")
            
            # 실제 데이터베이스에서 products 데이터 조회
            products_raw = db_manager.get_all_products(limit)
            
            if not products_raw:
                return [types.TextContent(type="text", text="MySQL에서 제품 데이터를 찾을 수 없습니다.")]
            
            # ProductInfo 스키마에 맞게 데이터 변환
            products = []
            for product_raw in products_raw:
                try:
                    # MySQL 데이터를 ProductInfo 스키마에 맞게 변환
                    product_info = ProductInfo(
                        product_id=str(product_raw.get('product_id', '')),
                        product_name=product_raw.get('product_name', ''),
                        category=product_raw.get('category', ''),
                        brand=product_raw.get('brand', ''),
                        power_watts=float(product_raw.get('power_watts', 0)),
                        price=float(product_raw.get('price', 0)),
                        release_date=product_raw.get('release_date', datetime.now()),
                        specifications=product_raw.get('specifications', {})
                    )
                    products.append(product_info.dict())
                except Exception as e:
                    logger.warning(f"제품 데이터 변환 오류 (ID: {product_raw.get('product_id', 'unknown')}): {str(e)}")
                    continue
            
            result = f"MySQL products 데이터 조회 완료 ({len(products)}개):\n"
            for i, product in enumerate(products[:3]):  # 처음 3개만 표시
                result += f"- 제품 ID: {product['product_id']}\n"
                result += f"- 이름: {product['product_name']}\n"
                result += f"- 카테고리: {product['category']}\n"
                result += f"- 브랜드: {product['brand']}\n"
                result += f"- 가격: {product['price']:,}원\n"
                result += f"- power_watts: {product['power_watts']}W\n"
                result += f"- 출시일: {product['release_date']}\n"
                result += f"- 사양: {product['specifications']}\n\n"
            
            if len(products) > 3:
                result += f"... 총 {len(products)}개 제품 조회됨\n"
            
            # 조회된 데이터를 메모리에 임시 저장 (다음 tool에서 사용하기 위해)
            redis_client = db_manager.redis
            if redis_client:
                redis_client.setex("temp:products_mysql", 300, json.dumps(products, default=str))
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"MySQL products 조회 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]


    async def _store_products_to_redis(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """Redis에 products 데이터를 벡터 형태로 저장 - 개선된 버전"""
        products_data = arguments.get("products_data", [])
        
        try:
            # Redis 클라이언트 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            # products_data가 비어있으면 MySQL에서 가져온 임시 데이터 사용
            if not products_data:
                temp_data = redis_client.get("temp:products_mysql")
                if temp_data:
                    products_data = json.loads(temp_data)
                else:
                    return [types.TextContent(type="text", text="저장할 제품 데이터가 없습니다.")]
            
            logger.info(f"Redis에 {len(products_data)}개 제품 데이터를 벡터 형태로 저장")
            
            # 제품 데이터와 벡터 임베딩을 함께 저장
            stored_count = 0
            vector_batch = []
            
            for product in products_data:
                try:
                    # ProductInfo로 변환
                    product_info = ProductInfo(**product)
                    
                    # 제품 정보를 텍스트로 변환
                    product_text = vector_manager.create_product_text(product_info)
                    
                    # 벡터 임베딩 생성
                    embedding = vector_manager.create_embedding(product_text)
                    
                    # Redis에 제품 정보와 벡터를 함께 저장
                    product_key = f"product:{product_info.product_id}"
                    vector_key = f"vector:{product_info.product_id}"
                    
                    # 제품 데이터 저장
                    redis_client.setex(product_key, 3600, json.dumps(product, default=str))
                    
                    # 벡터 데이터 저장 (numpy array를 bytes로 변환)
                    vector_data = {
                        "product_id": product_info.product_id,
                        "vector": embedding.tobytes().decode('latin1'),
                        "vector_shape": embedding.shape,
                        "product_text": product_text
                    }
                    redis_client.setex(vector_key, 3600, json.dumps(vector_data, default=str))
                    
                    vector_batch.append({
                        "product_id": product_info.product_id,
                        "vector": embedding,
                        "product_info": product
                    })
                    
                    stored_count += 1
                    
                except Exception as e:
                    logger.warning(f"제품 저장 오류 (ID: {product.get('product_id', 'unknown')}): {str(e)}")
                    continue
            
            # 전체 제품 목록도 저장 (빠른 조회를 위해)
            products_index_key = "products:index"
            product_ids = [p["product_id"] for p in vector_batch]
            redis_client.setex(products_index_key, 3600, json.dumps(product_ids))
            
            # 벡터 검색을 위한 인덱스 저장
            vectors_index_key = "vectors:all"
            vectors_data = {
                "product_ids": [v["product_id"] for v in vector_batch],
                "embeddings_info": f"{len(vector_batch)}개 벡터 저장 완료"
            }
            redis_client.setex(vectors_index_key, 3600, json.dumps(vectors_data))
            
            result = f"Redis에 products 데이터 벡터 저장 완료:\n"
            result += f"- 저장된 제품 수: {stored_count}\n"
            result += f"- 벡터 차원: {vector_batch[0]['vector'].shape if vector_batch else 'N/A'}\n"
            result += f"- 제품 데이터 키 패턴: product:{{product_id}}\n"
            result += f"- 벡터 데이터 키 패턴: vector:{{product_id}}\n"
            result += f"- 인덱스 키: {products_index_key}, {vectors_index_key}\n"
            result += f"- 만료 시간: 3600초 (1시간)\n\n"
            
            # 저장된 첫 3개 제품 정보 표시
            for i, item in enumerate(vector_batch[:3]):
                result += f"{i+1}. 제품 ID: {item['product_id']}\n"
                result += f"   - 벡터 크기: {item['vector'].shape}\n"
                result += f"   - 제품명: {item['product_info']['product_name']}\n"
                result += f"   - 카테고리: {item['product_info']['category']}\n\n"
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"Redis products 벡터 저장 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]



    async def _find_similar_devices_vector(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """벡터 유사도 검색으로 유사 기기 찾기 - 개선된 버전"""
        user_device_info = arguments.get("user_device_info", {})
        limit = arguments.get("limit", 3)
        
        try:
            logger.info(f"벡터 유사도 검색으로 유사 기기 {limit}개 추출")
            
            # Redis 클라이언트 가져오기
            redis_client = db_manager.redis
            if not redis_client:
                return [types.TextContent(type="text", text="Redis 연결이 비활성화되어 있습니다.")]
            
            # 사용자 기기 정보를 벡터로 변환
            user_device_text = self._create_device_text(user_device_info)
            user_embedding = vector_manager.create_embedding(user_device_text)
            
            # 저장된 모든 제품 ID 가져오기
            products_index = redis_client.get("products:index")
            if not products_index:
                return [types.TextContent(type="text", text="Redis에서 제품 인덱스를 찾을 수 없습니다.")]
            
            product_ids = json.loads(products_index)
            
            # 각 제품과의 유사도 계산
            similarities = []
            for product_id in product_ids:
                try:
                    # 제품 벡터 데이터 가져오기
                    vector_key = f"vector:{product_id}"
                    vector_data = redis_client.get(vector_key)
                    
                    if vector_data:
                        vector_info = json.loads(vector_data)
                        
                        # bytes를 numpy array로 복원
                        product_vector = np.frombuffer(
                            bytes(vector_info["vector"], 'latin1'),
                            dtype=np.float32
                        ).reshape(vector_info["vector_shape"])
                        
                        # 유사도 계산
                        similarity = vector_manager.calculate_similarity(user_embedding, product_vector)
                        
                        # 제품 정보 가져오기
                        product_key = f"product:{product_id}"
                        product_data = redis_client.get(product_key)
                        
                        if product_data:
                            product_info = json.loads(product_data)
                            similarities.append({
                                "product_info": product_info,
                                "similarity_score": float(similarity),
                                "product_id": product_id
                            })
                        
                except Exception as e:
                    logger.warning(f"제품 {product_id} 유사도 계산 오류: {str(e)}")
                    continue
            
            # 유사도 기준으로 정렬하고 상위 N개 선택
            similarities.sort(key=lambda x: x["similarity_score"], reverse=True)
            top_similar = similarities[:limit]
            
            result = f"벡터 유사도 검색 완료:\n"
            result += f"- 사용자 기기 텍스트: {user_device_text}\n"
            result += f"- 전체 제품 수: {len(product_ids)}\n"
            result += f"- 계산된 유사도: {len(similarities)}개\n"
            result += f"- 유사 기기 {len(top_similar)}개 추출:\n\n"
            
            for i, item in enumerate(top_similar):
                product = item["product_info"]
                result += f"{i+1}. 제품 ID: {product['product_id']}\n"
                result += f"   - 이름: {product['product_name']}\n"
                result += f"   - 유사도 점수: {item['similarity_score']:.4f}\n"
                result += f"   - power_watts: {product['power_watts']}W\n"
                result += f"   - 가격: {product['price']:,}원\n"
                result += f"   - 브랜드: {product['brand']}\n"
                result += f"   - 카테고리: {product['category']}\n\n"
            
            # 결과를 임시 저장 (다음 tool에서 사용하기 위해)
            redis_client.setex("temp:similar_devices", 300, json.dumps(top_similar, default=str))
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"벡터 유사도 검색 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]
    
    def _create_device_text(self, device_info: Dict[str, Any]) -> str:
        """사용자 기기 정보를 텍스트로 변환"""
        text_parts = []
        
        # 기기 기본 정보
        if "type" in device_info:
            text_parts.append(device_info["type"])
        if "brand" in device_info:
            text_parts.append(device_info["brand"])
        if "model" in device_info:
            text_parts.append(device_info["model"])
        
        # 전력 정보
        if "power_watts" in device_info:
            text_parts.append(f"power:{device_info['power_watts']}W")
        
        # 기타 사양
        for key, value in device_info.items():
            if key not in ["type", "brand", "model", "power_watts"]:
                text_parts.append(f"{key}:{value}")
        
        return " ".join(text_parts)
        
    async def _run_inference_models(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """
        시뮬레이션 전용 추론 - 기존 WindowOrchestrator 구조 활용
        power_watts 값만 교체하여 시뮬레이션
        """
        similar_devices = arguments.get("similar_devices", [])
        
        try:
            logger.info(f"[SIMULATION] 추론 실행 - 원본 데이터 보존")
            
            redis_client = db_manager.redis
            
            # 유사 기기 데이터
            similar_data = redis_client.get("temp:similar_devices")
            if not similar_data:
                return [types.TextContent(type="text", text="유사 기기 데이터를 찾을 수 없습니다.")]
            
            similar_devices_data = json.loads(similar_data)
            
            # 원본 device_id 찾기
            device_id = None
            for key in redis_client.scan_iter("mcp:temp:device_context:*"):
                device_id = key.split(":")[-1]
                break
            
            if not device_id:
                return [types.TextContent(type="text", text="원본 device_id를 찾을 수 없습니다.")]
            
            # 기존 데이터 가져오기
            user_power_pattern = self._get_user_power_pattern(device_id)
            user_metadata = self._get_user_metadata(device_id)
            
            inference_results = []
            result = f"[SIMULATION] 추론 실행:\n"
            result += f"- 원본 기기: {device_id}\n"
            result += f"- 시뮬레이션 대상: {len(similar_devices_data)}개\n\n"
            
            for i, device_item in enumerate(similar_devices_data):
                device_info = device_item["product_info"]
                new_power_watts = float(device_info.get('power_watts', 200))
                
                try:
                    # 시뮬레이션용 패턴 생성 - power_watts 교체
                    simulation_pattern = self._replace_power_pattern(
                        user_power_pattern, 
                        new_power_watts
                    )
                    
                    # 시뮬레이션용 메타데이터 (deep copy로 원본 보호)
                    simulation_meta = copy.deepcopy(user_metadata)
                    
                    # 시뮬레이션 입력 생성 - WindowOrchestrator 방식 활용
                    simulation_inputs = self._build_simulation_inputs(
                        simulation_pattern,
                        simulation_meta,
                        device_id,
                        device_info
                    )

                    cat = (device_info.get("category") or "etc").lower()
                    ch_1based = appliance_slot_from_name(cat)    # 1..24
                    ch_idx = ch_1based - 1                       # 0..23

                    # TFT 모델 추론 (+ 역스케일 내부적용)
                    prediction = self._run_tft_inference(simulation_inputs, channel_idx=ch_idx)
                    
                    # 결과 분석
                    predicted_30days = prediction.tolist() if hasattr(prediction, 'tolist') else prediction
                    total_predicted = sum(predicted_30days) if isinstance(predicted_30days, list) else float(prediction)
                    avg_daily = total_predicted / 30
                    
                    # 현재 대비 변화율 계산
                    current_total = sum(sum(day) for day in user_power_pattern)
                    current_avg = current_total / len(user_power_pattern) if user_power_pattern else 1
                    change_percent = ((avg_daily - current_avg) / current_avg * 100) if current_avg > 0 else 0
                    
                    from datetime import date, timedelta
                    start_date = date.today() + timedelta(days=1)
                    end_date = start_date + timedelta(days=29)
                    
                    # 추론 결과 캐싱
                    cache_key = f"simulation:inference:{device_info['product_id']}"
                    inference_data = {
                        "product_id": device_info['product_id'],
                        "product_name": device_info['product_name'],
                        "power_watts": new_power_watts,
                        "predicted_30days_total": total_predicted,
                        "avg_daily_wh": avg_daily,
                        "change_percent": change_percent,
                        "efficiency_score": max(0, min(100, 100 - abs(change_percent))),
                        "similarity_score": device_item.get("similarity_score", 0.0),
                        "is_simulation": True,
                        "daily_wh": [float(x) for x in (predicted_30days if isinstance(predicted_30days, list) else list(predicted_30days))],
                        "start_date": start_date.isoformat(),
                        "end_date": end_date.isoformat()
                    }
                    
                    redis_client.setex(cache_key, 1800, json.dumps(inference_data, default=str))
                    inference_results.append(inference_data)
                    
                    result += f"{i+1}. {device_info['product_name']} (ID: {device_info['product_id']})\n"
                    result += f"   - 제품 전력: {new_power_watts}W\n"
                    result += f"   - 예측 변화율: {change_percent:+.1f}%\n"
                    result += f"   - 효율 점수: {inference_data['efficiency_score']:.1f}/100\n\n"
                    
                except Exception as e:
                    logger.warning(f"[SIMULATION] 기기 {device_info['product_id']} 추론 실패: {str(e)}")
                    continue
            
            # 임시 저장 (다음 tool에서 사용)
            redis_client.setex("temp:inference_results", 300, json.dumps(inference_results, default=str))
            
            result += f"총 {len(inference_results)}개 제품 시뮬레이션 완료"
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"[SIMULATION] 추론 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    def _get_active_hours(self, pattern: List[List[float]]) -> List[int]:
        """패턴에서 활성 시간대 추출 - 재사용 가능"""
        active_hours = set()
        for day in pattern:
            for hour, wh in enumerate(day):
                if wh > 10:  # 임계값
                    active_hours.add(hour)
        return sorted(list(active_hours))

    def _replace_power_pattern(self, original_pattern: List[List[float]], 
                           new_power_watts: float) -> List[List[float]]:
        """활성 시간대만 교체하는 로직 개선"""
        simulation_pattern = []
        
        # 활성 시간대 먼저 파악
        active_hours = self._get_active_hours(original_pattern)
        
        for day in original_pattern:
            simulated_day = []
            for hour_idx, hour_wh in enumerate(day):
                # 활성 시간대에만 새 전력값 적용
                if hour_idx in active_hours and hour_wh > 10:
                    simulated_day.append(new_power_watts)
                else:
                    simulated_day.append(0)
            simulation_pattern.append(simulated_day)
        
        return simulation_pattern

    def _build_simulation_inputs(self, simulation_pattern: List[List[float]],
                             simulation_meta: Dict[str, Any],
                             original_device_id: str,
                             new_device_info: Dict[str, Any]) -> Dict[str, np.ndarray]:
        """시뮬레이션용 모델 입력 생성"""
        from app.adapters.feature_mapper import map_daily_inputs_to_features
        
        # 14일치 피처 생성
        features_list = []
        static_features = None
        
        # 활성 시간대 계산 - _get_active_hours 활용
        active_hours = self._get_active_hours(simulation_pattern)
        
        # 시뮬레이션 기기 정보 추가
        sim_device = {
            "name": new_device_info.get("category", "appliance").lower(),
            "deviceId": f"sim_{new_device_info['product_id']}",
            "energy_efficiency": new_device_info.get("energy_efficiency", 85.0),
            "active_inactive": active_hours  # 실제 활성 시간대 사용
        }
        
        # 시뮬레이션용 메타데이터 (deep copy)
        simulation_meta = copy.deepcopy(simulation_meta)
        
        # 기존 appliances에 시뮬레이션 기기 추가
        if "appliances" not in simulation_meta:
            simulation_meta["appliances"] = []
        simulation_meta["appliances"] = simulation_meta["appliances"][:] + [sim_device]
        
        # 각 날짜별로 피처 생성
        for day_idx, hourly_wh in enumerate(simulation_pattern[-14:]):
            static_51, daily_59 = map_daily_inputs_to_features(
                daily_meta=simulation_meta,
                device_id=f"sim_{new_device_info['product_id']}",
                hourly_wh=hourly_wh
            )
            
            features_list.append(daily_59)
            if static_features is None:
                static_features = static_51
        
        # 텐서 형태로 변환
        features = np.array(features_list)[None, None, :, :]  # (1,1,14,59)
        static_features = np.array(static_features)[None, :]   # (1,51)

        # 입력 스케일링 적용
        features = self._scale_features(features)

        return {
            "features": features,
            "static_features": static_features
        }

        
    def _get_user_power_pattern(self, device_id: str = None) -> List[List[float]]:
        """기존 슬라이딩 윈도우에서 14일 패턴 추출 (읽기 전용)"""
        try:
            # WindowOrchestrator의 슬라이딩 윈도우 활용
            window_samples = self.window_orchestrator.win_store.get_window(str(device_id))
            
            if window_samples and len(window_samples) >= 14:
                # DailyPowerSample 객체들에서 hourly_wh 추출
                pattern = [sample.hourly_wh[:] for sample in window_samples[-14:]]
                return pattern
            
            # Redis 임시 데이터에서 가져오기
            redis_client = db_manager.redis
            temp_key = f"mcp:temp:device_context:{device_id}"
            temp_data = redis_client.get(temp_key)
            
            if temp_data:
                context = json.loads(temp_data)
                samples = context.get("window_samples", [])
                if len(samples) >= 14:
                    pattern = [s["hourly_wh"] for s in samples[-14:]]
                    return pattern
                    
        except Exception as e:
            logger.error(f"전력 패턴 추출 오류: {str(e)}")
        
        # fallback
        return self._generate_dummy_pattern()
    
    def _get_user_metadata(self, device_id: str = None) -> Dict[str, Any]:
        """캐시된 메타데이터 활용 (읽기 전용)"""
        try:
            # user_metadata_cache 직접 활용
            metadata = user_metadata_cache.get_by_device(str(device_id))
            if metadata:
                return metadata
            
            # Redis 임시 데이터 확인
            redis_client = db_manager.redis
            temp_key = f"mcp:temp:device_context:{device_id}"
            temp_data = redis_client.get(temp_key)
            
            if temp_data:
                context = json.loads(temp_data)
                return context.get("metadata", {})
                
        except Exception as e:
            logger.error(f"메타데이터 조회 오류: {str(e)}")
        
        return self._generate_dummy_metadata()

    async def _select_best_recommendation(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """최적 기기 선택 - 기존 로직 유지"""
        try:
            logger.info("MCP agent를 통한 최적 기기 선택")
            
            redis_client = db_manager.redis
            
            # 캐시된 추론 결과 가져오기
            inference_data = redis_client.get("temp:inference_results")
            if not inference_data:
                return [types.TextContent(type="text", text="추론 결과를 찾을 수 없습니다.")]
            
            inference_results = json.loads(inference_data)
            
            if not inference_results:
                return [types.TextContent(type="text", text="추론 결과가 비어있습니다.")]
            
            # 종합 점수 계산
            for res in inference_results:
                res['combined_score'] = (
                    res.get('efficiency_score', 0) * 0.5 +           # 효율 50%
                    res.get('similarity_score', 0) * 100 * 0.3 +     # 유사도 30%
                    (100 - min(100, abs(res.get('change_percent', 0)))) * 0.2  # 절감율 20%
                )
            
            # 최고 점수 기기 선택
            best_result = max(inference_results, key=lambda x: x.get('combined_score', 0))
            
            result = f"MCP Agent 최적 기기 선택:\n\n"
            result += f"최종 선택: {best_result['product_name']}\n"
            result += f"- 제품 ID: {best_result['product_id']}\n"
            result += f"- 추천 점수: {best_result['combined_score']/100:.2f}\n"
            result += f"- 전력 변화: {best_result['change_percent']:+.1f}%\n"
            result += f"- 효율 점수: {best_result['efficiency_score']:.1f}/100\n"
            result += f"- 유사도: {best_result['similarity_score']:.3f}\n\n"
            
            # 추천 근거
            if best_result['change_percent'] < 0:
                rationale = f"전력 효율 {abs(best_result['change_percent']):.1f}% 절감 효과"
            else:
                rationale = f"성능 향상으로 {best_result['change_percent']:.1f}% 전력 증가"
            
            result += f"추천 근거: {rationale}"
            
            # 최종 응답 포맷
            final_response = {
                "productId": best_result['product_id'],
                "score": best_result['combined_score'] / 100,
                "rationale": rationale
            }
            
            # 임시 저장
            redis_client.setex("mcp:final_recommendation", 300, json.dumps(final_response))
            
            return [types.TextContent(type="text", text=result)]
            
        except Exception as e:
            logger.error(f"최적 기기 선택 오류: {str(e)}")
            return [types.TextContent(type="text", text=f"오류 발생: {str(e)}")]

    
    def _run_tft_inference(
        self,
        model_inputs: Dict[str, np.ndarray],
        channel_idx: Optional[int],
        base_pattern_24: np.ndarray,
        daily_meta: Dict,
        sim_device_id: str,
    ) -> np.ndarray:
        """
        TFT 추론(롤링 30일) + 스케일/역스케일 일관 적용.
        - model_inputs["features"]: (1,1,14,59)  ← '원본 스케일'이어도 OK (내부에서 스케일 적용)
        - model_inputs["static_features"]: (1,51)
        - channel_idx: 0..23 (채널별 target scaler 있을 때 사용), 없으면 전체 target_scaler 사용
        - base_pattern_24: (24,) 합=1 인 시간대 비율
        - daily_meta, sim_device_id: 59D 재생성(map_daily_inputs_to_features)용
        """
        import os
        from pathlib import Path
        import numpy as np
        import torch
        from models.multi_channel_tft_model import MultiChannelTemporalFusionTransformer
        from app.adapters.feature_mapper import map_daily_inputs_to_features

        # -------- 내부 유틸(스케일러가 없을 때도 동작하도록 안전 가드) --------
        feat_scaler  = getattr(self, "feature_scaler", None)        # StandardScaler or None
        tgt_scaler   = getattr(self, "target_scaler", None)         # StandardScaler or None
        ch_scalers   = getattr(self, "channel_target_scalers", None)  # dict[int->StandardScaler] or None
        horizon      = int(getattr(settings, "prediction_horizon_days", 30))

        def _scale_features(arr_1_1_T_59: np.ndarray) -> np.ndarray:
            # arr shape: (1,1,T,59)
            if feat_scaler is None:
                return arr_1_1_T_59
            T = arr_1_1_T_59.shape[2]
            flat = arr_1_1_T_59.reshape(-1, arr_1_1_T_59.shape[-1])  # (T,59)
            flat = feat_scaler.transform(flat)
            return flat.reshape(1, 1, T, -1)

        def _inverse_targets(vec_T: np.ndarray, ch_idx_opt: Optional[int]) -> np.ndarray:
            # vec_T shape: (pred_len,) —> 역정규화 후 (pred_len,)
            if ch_scalers and ch_idx_opt is not None and ch_idx_opt in ch_scalers:
                s = ch_scalers[ch_idx_opt]
                return s.inverse_transform(vec_T.reshape(-1, 1)).reshape(-1)
            if tgt_scaler is not None:
                return tgt_scaler.inverse_transform(vec_T.reshape(-1, 1)).reshape(-1)
            return vec_T

        def _norm_pattern(p: np.ndarray) -> np.ndarray:
            p = np.asarray(p, dtype=np.float32)
            s = float(p.sum())
            if s <= 1e-8:
                return np.ones(24, dtype=np.float32) / 24.0
            return (p / s).astype(np.float32)

        base_pattern = _norm_pattern(base_pattern_24)

        # -------- 모델/체크포인트 로드 및 pred_len 감지 --------
        device = torch.device("cuda:4" if torch.cuda.is_available() else "cpu")
        model_path = Path("ai-server/models/trained_tft_model.pth")
        if not model_path.exists():
            model_path = Path("models/trained_tft_model.pth")
            if not model_path.exists():
                logger.warning("TFT 모델 파일을 찾을 수 없음. 더미 예측값 반환")
                return self._generate_dummy_prediction()

        ckpt = torch.load(model_path, map_location=device)
        state = ckpt.get("model_state_dict", ckpt)

        inferred_pred_len = None
        for k, v in state.items():
            # output head projection의 out_features (= pred_len) 감지
            if k.startswith("output_layers.0") and k.endswith("3.weight") and getattr(v, "ndim", 0) == 2:
                inferred_pred_len = int(v.shape[0])
                break
        pred_len = inferred_pred_len or 7  # fallback

        model = MultiChannelTemporalFusionTransformer(
            num_channels=1,              # 단일 디바이스 시뮬
            sequence_length=14,
            prediction_length=pred_len,  # 체크포인트와 일치
            feature_dim=59,
            static_feature_dim=51,
            hidden_size=64,
            num_heads=4,
            num_layers=2,
            dropout=0.1,
        ).to(device)
        model.load_state_dict(state)  # strict=True
        model.eval()
        torch.set_grad_enabled(False)

        # -------- 입력 스케일 → 1회 추론 + 창 전진을 horizon까지 롤링 --------
        # 원본 입력(feature)은 (1,1,14,59), static은 (1,51)
        window = np.asarray(model_inputs["features"], dtype=np.float32).copy()
        x_stat = torch.from_numpy(np.asarray(model_inputs["static_features"], np.float32)).to(device)

        # feature 스케일 적용
        window = _scale_features(window)

        remain = horizon
        outs: list[float] = []

        while remain > 0:
            # 1) 한 번 forward (pred_len)
            with torch.no_grad():
                x_feat = torch.from_numpy(window).to(device)  # (1,1,14,59) (스케일된 상태)
                y = model(x_feat, x_stat)                    # (1,1,pred_len)
                y = y.squeeze().detach().cpu().numpy()       # (pred_len,)  --- 스케일된 타겟

            # 2) 역스케일로 원본 Wh 복원
            y = _inverse_targets(y, channel_idx)

            take = min(pred_len, remain)
            outs.extend(y[:take].tolist())

            # 3) 창 전진: y[i] (일일 총합 Wh)을 시간대별 분배 → 59D 재생성 → **스케일 적용** 후 append
            for i in range(take):
                total_wh = float(max(y[i], 0.0))
                hourly_wh = (base_pattern * total_wh).astype(np.float32).tolist()

                # 59D 생성 (여기서 daily_meta & sim_device_id 필요)
                _, daily_59 = map_daily_inputs_to_features(
                    daily_meta=daily_meta,
                    device_id=sim_device_id,
                    hourly_wh=hourly_wh,
                )
                # (1,1,1,59)로 만들어 스케일 → 창 뒤에 붙이기
                next_row = np.asarray(daily_59, dtype=np.float32)[None, None, None, :]  # (1,1,1,59)
                next_row = _scale_features(next_row)

                # 왼쪽 하나 빼고 오른쪽에 붙이는 sliding
                window = np.concatenate([window[:, :, 1:, :], next_row], axis=2)

            remain -= take

        return np.asarray(outs, dtype=np.float32)

    
    def _generate_dummy_prediction(self) -> np.ndarray:
        """모델 추론 실패 시 더미 예측값 생성"""
        import numpy as np
        # 30일간 일정한 패턴의 더미 예측
        np.random.seed(42)
        base_daily = 2000  # 기본 일일 소비량 (Wh)
        variation = np.random.normal(0, 200, 30)  # 일간 변동
        prediction = np.maximum(base_daily + variation, 500)  # 최소 500Wh
        return prediction
    
    def _generate_dummy_pattern(self) -> List[List[float]]:
        """fallback용 더미 패턴 생성"""
        import random
        random.seed(42)
        
        pattern = []
        for day in range(14):
            daily_pattern = []
            for hour in range(24):
                if 6 <= hour <= 8 or 18 <= hour <= 22:  # 피크 시간
                    base_power = random.uniform(150, 250)
                elif 23 <= hour or hour <= 5:  # 야간
                    base_power = random.uniform(50, 100)
                else:  # 일반 시간
                    base_power = random.uniform(100, 180)
                daily_pattern.append(base_power)
            pattern.append(daily_pattern)
        
        return pattern

    def _generate_dummy_metadata(self) -> Dict[str, Any]:
        """fallback용 더미 메타데이터"""
        return {
            "houseId": "dummy_house_001",
            "houseType": 1,
            "temperature": 22.5,
            "humidity": 65.0,
            "appliances": [
                {
                    "name": "refrigerator",
                    "deviceId": "dummy_fridge",
                    "energy_efficiency": 85.0,
                    "active_inactive": list(range(24))
                }
            ]
        }

    async def _get_final_recommendation(self, arguments: Dict[str, Any]) -> List[types.TextContent]:
        """최종 추천 결과를 반환하고 MongoDB에 저장"""
        try:
            redis_client = db_manager.redis
            
            # 1. Redis에서 최종 추천 결과 가져오기
            final_recommendation = redis_client.get("mcp:final_recommendation")
            if not final_recommendation:
                return [types.TextContent(type="text", text="최종 추천 결과를 찾을 수 없습니다.")]
            
            final_data = json.loads(final_recommendation)
            product_id = final_data.get("productId")
            
            # 2. 해당 제품의 추론 결과 가져오기
            inference_key = f"simulation:inference:{product_id}"
            inference_data = redis_client.get(inference_key)
            
            if inference_data:
                inference_result = json.loads(inference_data)
                
                # 3. device_id 찾기
                device_id = None
                for key in redis_client.scan_iter("mcp:temp:device_context:*"):
                    device_id = key.split(":")[-1]
                    break
                
                if device_id:
                    # 4. MongoDB 저장용 문서 생성
                    from datetime import date, timedelta
                    start_date = date.today() + timedelta(days=1)
                    
                    # 일별 예측값을 날짜별 딕셔너리로 변환
                    daily_predictions = {}
                    daily_wh = inference_result.get("daily_wh", [])
                    
                    for i, wh_value in enumerate(daily_wh[:30]):  # 30일간
                        pred_date = start_date + timedelta(days=i)
                        daily_predictions[pred_date.isoformat()] = float(wh_value)
                    
                    # MongoDB 문서 구성
                    recommendation_doc = {
                        "device_id": str(device_id),
                        "product_id": product_id,
                        "product_name": inference_result.get("product_name"),
                        "userId": f"user_{device_id}",  # 실제 user_id로 교체 필요
                        "recommendation_type": "replacement",
                        "generated_at": datetime.now(timezone.utc).isoformat(),
                        "model": {
                            "name": "MultiChannelTFT",
                            "version": "v1",
                            "prediction_length": 30,
                            "simulation": True
                        },
                        "horizon_days": 30,
                        "start_date": inference_result.get("start_date"),
                        "end_date": inference_result.get("end_date"),
                        "days": daily_predictions,  # 날짜별 예측값
                        "metrics": {
                            "total_predicted_wh": inference_result.get("predicted_30days_total"),
                            "avg_daily_wh": inference_result.get("avg_daily_wh"),
                            "change_percent": inference_result.get("change_percent"),
                            "efficiency_score": inference_result.get("efficiency_score"),
                            "similarity_score": inference_result.get("similarity_score"),
                            "combined_score": final_data.get("score", 0) * 100
                        },
                        "original_power_watts": 200,  # 현재 기기의 전력 (실제 값으로 교체 필요)
                        "new_power_watts": inference_result.get("power_watts"),
                        "rationale": final_data.get("rationale")
                    }
                    
                    # 5. MongoDB에 저장
                    try:
                        from app.databases.database_mongo import upsert_device_recommendation
                        saved_key = await upsert_device_recommendation(recommendation_doc)
                        
                        if saved_key:
                            logger.info(f"추천 결과 MongoDB 저장 완료: {saved_key}")
                            
                            # 응답에 MongoDB 저장 정보 추가
                            final_data["mongodb_saved"] = True
                            final_data["mongodb_key"] = saved_key
                            final_data["daily_predictions_count"] = len(daily_predictions)
                        else:
                            logger.warning("추천 결과 MongoDB 저장 실패")
                            final_data["mongodb_saved"] = False
                            
                    except Exception as e:
                        logger.error(f"MongoDB 저장 오류: {e}")
                        final_data["mongodb_saved"] = False
                        final_data["mongodb_error"] = str(e)
            
            # 6. 최종 결과 반환
            result_text = json.dumps(final_data, ensure_ascii=False, indent=2)
            return [types.TextContent(type="text", text=result_text)]
            
        except Exception as e:
            logger.error(f"최종 추천 처리 오류: {str(e)}")
            return [types.TextContent(type="text", text=json.dumps({"error": str(e)}))]


    
# MCP 서버 인스턴스
mcp_tools = WattsUpMCPTools()
