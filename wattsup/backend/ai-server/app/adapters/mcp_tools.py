"""
MCP Tools (fastapi-mcp용 FastAPI Router)
- FastAPI 라우트를 정의하면 fastapi-mcp가 OpenAPI 스키마를 읽어 MCP Tool로 자동 노출함
"""
from __future__ import annotations

from typing import List, Dict, Any, Optional
import asyncio, time, json, copy, logging, pickle, os
import numpy as np

from datetime import datetime, timezone
from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.databases.database import db_manager
from app.schemas import ProductInfo
from app.core.config import settings
from app.adapters.window_orchestrator import WindowOrchestrator
from app.services.sliding_window_store import SlidingWindowStore, DailyPowerSample
from app.adapters.user_metadata_cache import user_metadata_cache
from app.adapters.feature_mapper import (
    map_daily_inputs_to_features,
    appliance_slot_from_name,
)

# SentenceTransformer는 최초 로딩 시 비용이 큼(인터넷 필요할 수 있음)
# 배포 환경 네트워크 제약이 있으면 로컬 캐시/대체 모델 고려
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)

# ---------------------------
# Pydantic I/O 모델 (OpenAPI → MCP Tool 스키마)
# ---------------------------
class InGetUserDeviceInfo(BaseModel):
    device_id: str | int = Field(..., description="디바이스 ID (문자/숫자 허용)")

class InGetProducts(BaseModel):
    limit: int = Field(100, ge=1, le=5000, description="조회할 제품 수")

class InStoreProducts(BaseModel):
    products_data: List[Dict[str, Any]] = Field(..., description="저장할 제품 레코드 목록 (ProductInfo 스키마)")

class InFindSimilar(BaseModel):
    user_device_info: Dict[str, Any] = Field(..., description="사용자 기기 메타(간단 텍스트 생성용)")
    limit: int = Field(3, ge=1, le=50, description="상위 유사 기기 개수")

class InRunInference(BaseModel):
    # 실제로는 Redis에 쌓인 temp:similar_devices를 사용하므로 선택 파라미터
    similar_devices: Optional[List[Dict[str, Any]]] = Field(None, description="(옵션) 직접 전달 시 사용")

class InSelectBest(BaseModel):
    # 내부적으로 Redis의 temp:inference_results를 사용하지만, 스키마를 남겨 MCP 툴 입력 명세를 명확히 함
    similar_devices: Optional[List[Dict[str, Any]]] = None
    inference_results: Optional[List[Dict[str, Any]]] = None
    user_device_info: Optional[Dict[str, Any]] = None

class OutText(BaseModel):
    text: str

class OutJSON(BaseModel):
    data: Dict[str, Any]

# ---------------------------
# Vector / Feature Utils
# ---------------------------
class VectorManager:
    """벡터 임베딩 및 유사도 검색 관리 클래스"""
    def __init__(self):
        self.embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
        self.window_orchestrator = WindowOrchestrator(window_days=14)

        self.feature_scaler = None
        self.target_scaler = None
        self.channel_scalers = None
        self._load_scalers(os.path.join(str(settings.model_path), "scalers.pkl"))

    def _load_scalers(self, path: str) -> None:
        try:
            with open(path, "rb") as f:
                s = pickle.load(f)
            self.feature_scaler = s.get("feature_scaler")
            self.target_scaler = s.get("target_scaler")
            self.channel_scalers = s.get("channel_scalers")
            logger.info(
                "[MCP] scalers loaded: feature=%s, target=%s, by_channel=%s",
                type(self.feature_scaler).__name__ if self.feature_scaler else None,
                type(self.target_scaler).__name__ if self.target_scaler else None,
                self.channel_scalers is not None,
            )
        except Exception as e:
            logger.warning(f"[MCP] scaler load failed ({path}): {e}")

    def scale_features(self, features: np.ndarray) -> np.ndarray:
        """features: (..., 59) 마지막 차원 표준화"""
        if self.feature_scaler is None:
            return features
        shp = features.shape
        X = features.reshape(-1, shp[-1])
        X = self.feature_scaler.transform(X)
        return X.reshape(shp)

    def inverse_targets(self, y: np.ndarray, channel_idx: Optional[int]) -> np.ndarray:
        if y is None:
            return y
        y = np.asarray(y)
        flat = y.reshape(-1, 1)

        inv = flat
        try:
            if self.channel_scalers:
                sc = self.channel_scalers.get(channel_idx, None)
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
        specs_text = " ".join([f"{k}:{v}" for k, v in product.specifications.items()])
        text = (
            f"{product.category} {product.brand} {product.product_name} "
            f"power:{product.power_watts}W price:{product.price} {specs_text}"
        )
        return text.strip()

    def create_embedding(self, text: str) -> np.ndarray:
        return self.embedding_model.encode(text)

    def cosine_sim(self, v1: np.ndarray, v2: np.ndarray) -> float:
        return float(np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2)))


vector_manager = VectorManager()

# ---------------------------
# 내부 서비스 클래스(기존 로직 최대 재사용)
# ---------------------------
class WattsUpService:
    def __init__(self):
        self.window_orchestrator = WindowOrchestrator(window_days=14)

    # ---------- 유틸 ----------
    def _get_active_hours(self, pattern: List[List[float]]) -> List[int]:
        active_hours = set()
        for day in pattern:
            for hour, wh in enumerate(day):
                if wh > 10:
                    active_hours.add(hour)
        return sorted(list(active_hours))

    def _mean_base_pattern(self, pattern_14x24: List[List[float]]) -> np.ndarray:
        """14일 패턴의 시간대 평균 분포(길이 24, 합=1)"""
        arr = np.asarray(pattern_14x24, dtype=np.float32)
        if arr.ndim != 2 or arr.shape[1] != 24:
            return np.ones(24, dtype=np.float32) / 24.0
        mean_24 = arr.mean(axis=0)
        s = float(mean_24.sum())
        if s <= 1e-8:
            return np.ones(24, dtype=np.float32) / 24.0
        return (mean_24 / s).astype(np.float32)

    def _replace_power_pattern(self, original_pattern: List[List[float]], new_power_watts: float) -> List[List[float]]:
        simulation_pattern = []
        active_hours = self._get_active_hours(original_pattern)
        for day in original_pattern:
            simulated_day = []
            for hour_idx, wh in enumerate(day):
                simulated_day.append(new_power_watts if (hour_idx in active_hours and wh > 10) else 0.0)
            simulation_pattern.append(simulated_day)
        return simulation_pattern

    def _get_user_power_pattern(self, device_id: str | int) -> List[List[float]]:
        try:
            window_samples = self.window_orchestrator.win_store.get_window(str(device_id))
            if window_samples and len(window_samples) >= 14:
                return [sample.hourly_wh[:] for sample in window_samples[-14:]]

            # Redis fallback
            redis_client = db_manager.redis
            if redis_client:
                temp_key = f"mcp:temp:device_context:{device_id}"
                temp_data = redis_client.get(temp_key)
                if temp_data:
                    context = json.loads(temp_data)
                    samples = context.get("window_samples", [])
                    if len(samples) >= 14:
                        return [s["hourly_wh"] for s in samples[-14:]]
        except Exception as e:
            logger.error(f"전력 패턴 추출 오류: {e}")
        return self._generate_dummy_pattern()

    def _get_user_metadata(self, device_id: str | int) -> Dict[str, Any]:
        try:
            metadata = user_metadata_cache.get_by_device(str(device_id))
            if metadata:
                return metadata
            redis_client = db_manager.redis
            if redis_client:
                temp_key = f"mcp:temp:device_context:{device_id}"
                temp_data = redis_client.get(temp_key)
                if temp_data:
                    context = json.loads(temp_data)
                    return context.get("metadata", {})
        except Exception as e:
            logger.error(f"메타데이터 조회 오류: {e}")
        return self._generate_dummy_metadata()

    def _generate_dummy_pattern(self) -> List[List[float]]:
        import random
        random.seed(42)
        pattern = []
        for _ in range(14):
            daily = []
            for h in range(24):
                if 6 <= h <= 8 or 18 <= h <= 22:
                    base = random.uniform(150, 250)
                elif h >= 23 or h <= 5:
                    base = random.uniform(50, 100)
                else:
                    base = random.uniform(100, 180)
                daily.append(base)
            pattern.append(daily)
        return pattern

    def _generate_dummy_metadata(self) -> Dict[str, Any]:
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
                    "active_inactive": list(range(24)),
                }
            ],
        }

    # ---------- 핵심 처리 ----------
    async def get_user_device_info_mongo(self, device_id: str | int) -> str:
        metadata = user_metadata_cache.get_by_device(str(device_id))
        if not metadata:
            return f"디바이스 {device_id}의 메타데이터를 찾을 수 없습니다."

        house_id = metadata.get("houseId")
        window_ready = self.window_orchestrator.win_store.is_ready(str(device_id))
        window_size = self.window_orchestrator.win_store.window_size(str(device_id))
        window_samples = self.window_orchestrator.win_store.get_window(str(device_id))

        result = []
        result.append("기기 정보 조회 완료:")
        result.append(f"- House ID: {house_id}")
        result.append(f"- Device ID: {device_id}")
        result.append(f"- 가전제품 수: {len(metadata.get('appliances', []))}")
        result.append(f"- 윈도우 준비 상태: {window_ready}")
        result.append(f"- 윈도우 크기: {window_size}일")
        if window_samples:
            result.append(f"- 최근 데이터: {window_samples[-1].day if window_samples else 'N/A'}")
            result.append(f"- 최근 일일 소비: {window_samples[-1].total_wh:.1f}Wh")

        # MCP 파이프라인용 임시 저장
        redis_client = db_manager.redis
        if redis_client:
            temp_key = f"mcp:temp:device_context:{device_id}"
            context_data = {
                "metadata": metadata,
                "house_id": house_id,
                "device_id": str(device_id),
                "window_ready": window_ready,
                "window_samples": [
                    {"day": s.day, "hourly_wh": s.hourly_wh, "total_wh": s.total_wh}
                    for s in (window_samples or [])
                ],
            }
            redis_client.setex(temp_key, 600, json.dumps(context_data, default=str))

        return "\n".join(result)

    async def get_products_from_mysql(self, limit: int = 100) -> str:
        logger.info(f"MySQL에서 products 데이터 {limit}개 조회")
        products_raw = db_manager.get_all_products(limit)
        if not products_raw:
            return "MySQL에서 제품 데이터를 찾을 수 없습니다."

        products = []
        for p in products_raw:
            try:
                pi = ProductInfo(
                    product_id=str(p.get("product_id", "")),
                    product_name=p.get("product_name", ""),
                    category=p.get("category", ""),
                    brand=p.get("brand", ""),
                    power_watts=float(p.get("power_watts", 0)),
                    price=float(p.get("price", 0)),
                    release_date=p.get("release_date", datetime.now()),
                    specifications=p.get("specifications", {}),
                )
                products.append(pi.dict())
            except Exception as e:
                logger.warning(f"제품 변환 오류 (ID:{p.get('product_id','unknown')}): {e}")
                continue

        head = [f"MySQL products 데이터 조회 완료 ({len(products)}개):"]
        for i, product in enumerate(products[:3]):
            head += [
                f"- 제품 ID: {product['product_id']}",
                f"- 이름: {product['product_name']}",
                f"- 카테고리: {product['category']}",
                f"- 브랜드: {product['brand']}",
                f"- 가격: {product['price']:,}원",
                f"- power_watts: {product['power_watts']}W",
                f"- 출시일: {product['release_date']}",
                f"- 사양: {product['specifications']}",
                "",
            ]
        if len(products) > 3:
            head.append(f"... 총 {len(products)}개 제품 조회됨")

        # 임시 저장 (다음 단계 용도)
        redis_client = db_manager.redis
        if redis_client:
            redis_client.setex("temp:products_mysql", 300, json.dumps(products, default=str))

        return "\n".join(head)

    async def store_products_to_redis(self, products_data: List[Dict[str, Any]]) -> str:
        redis_client = db_manager.redis
        if not redis_client:
            return "Redis 연결이 비활성화되어 있습니다."

        if not products_data:
            temp = redis_client.get("temp:products_mysql")
            if temp:
                products_data = json.loads(temp)
            else:
                return "저장할 제품 데이터가 없습니다."

        logger.info(f"Redis에 {len(products_data)}개 제품 벡터 저장")
        stored_count = 0
        vector_batch = []

        for product in products_data:
            try:
                pi = ProductInfo(**product)
                text = vector_manager.create_product_text(pi)
                emb = vector_manager.create_embedding(text)

                # 제품/벡터 저장
                product_key = f"product:{pi.product_id}"
                vector_key = f"vector:{pi.product_id}"
                redis_client.setex(product_key, 3600, json.dumps(product, default=str))
                vector_data = {
                    "product_id": pi.product_id,
                    "vector": emb.tobytes().decode("latin1"),
                    "vector_shape": emb.shape,
                    "product_text": text,
                }
                redis_client.setex(vector_key, 3600, json.dumps(vector_data, default=str))

                vector_batch.append({"product_id": pi.product_id, "vector": emb, "product_info": product})
                stored_count += 1
            except Exception as e:
                logger.warning(f"제품 저장 오류 (ID:{product.get('product_id','unknown')}): {e}")
                continue

        # 인덱스
        products_index_key = "products:index"
        redis_client.setex(products_index_key, 3600, json.dumps([p["product_id"] for p in vector_batch]))
        vectors_index_key = "vectors:all"
        redis_client.setex(
            vectors_index_key, 3600, json.dumps({"product_ids": [v["product_id"] for v in vector_batch]})
        )

        lines = [
            "Redis에 products 데이터 벡터 저장 완료:",
            f"- 저장된 제품 수: {stored_count}",
            f"- 벡터 차원: {vector_batch[0]['vector'].shape if vector_batch else 'N/A'}",
            f"- 제품 키: product:{{product_id}}",
            f"- 벡터 키: vector:{{product_id}}",
            f"- 인덱스 키: {products_index_key}, {vectors_index_key}",
            f"- 만료: 3600초",
            "",
        ]
        for i, item in enumerate(vector_batch[:3]):
            prod = item["product_info"]
            lines += [
                f"{i+1}. 제품 ID: {item['product_id']}",
                f"   - 벡터 크기: {item['vector'].shape}",
                f"   - 제품명: {prod['product_name']}",
                f"   - 카테고리: {prod['category']}",
                "",
            ]
        return "\n".join(lines)

    async def find_similar_devices_vector(self, user_device_info: Dict[str, Any], limit: int = 3) -> str:
        redis_client = db_manager.redis
        if not redis_client:
            return "Redis 연결이 비활성화되어 있습니다."

        user_text = self._create_device_text(user_device_info)
        user_emb = vector_manager.create_embedding(user_text)

        products_index = redis_client.get("products:index")
        if not products_index:
            return "Redis에서 제품 인덱스를 찾을 수 없습니다."
        product_ids = json.loads(products_index)

        similarities = []
        for pid in product_ids:
            try:
                vkey = f"vector:{pid}"
                vdata = redis_client.get(vkey)
                if not vdata:
                    continue
                vinfo = json.loads(vdata)
                prod_vec = np.frombuffer(bytes(vinfo["vector"], "latin1"), dtype=np.float32).reshape(
                    vinfo["vector_shape"]
                )
                sim = vector_manager.cosine_sim(user_emb, prod_vec)

                pkey = f"product:{pid}"
                pdata = redis_client.get(pkey)
                if pdata:
                    pinfo = json.loads(pdata)
                    similarities.append({"product_info": pinfo, "similarity_score": float(sim), "product_id": pid})
            except Exception as e:
                logger.warning(f"유사도 계산 오류 pid={pid}: {e}")
                continue

        similarities.sort(key=lambda x: x["similarity_score"], reverse=True)
        topk = similarities[:limit]

        # 캐시
        redis_client.setex("temp:similar_devices", 300, json.dumps(topk, default=str))

        lines = [
            "벡터 유사도 검색 완료:",
            f"- 사용자 기기 텍스트: {user_text}",
            f"- 전체 제품 수: {len(product_ids)}",
            f"- 계산된 유사도: {len(similarities)}개",
            f"- 유사 기기 {len(topk)}개 추출:",
            "",
        ]
        for i, item in enumerate(topk):
            p = item["product_info"]
            lines += [
                f"{i+1}. 제품 ID: {p['product_id']}",
                f"   - 이름: {p['product_name']}",
                f"   - 유사도 점수: {item['similarity_score']:.4f}",
                f"   - power_watts: {p['power_watts']}W",
                f"   - 가격: {p['price']:,}원",
                f"   - 브랜드: {p['brand']}",
                f"   - 카테고리: {p['category']}",
                "",
            ]
        return "\n".join(lines)

    def _create_device_text(self, device_info: Dict[str, Any]) -> str:
        parts = []
        for k in ("type", "brand", "model"):
            if k in device_info and device_info[k]:
                parts.append(str(device_info[k]))
        if "power_watts" in device_info:
            parts.append(f"power:{device_info['power_watts']}W")
        for k, v in device_info.items():
            if k not in ("type", "brand", "model", "power_watts"):
                parts.append(f"{k}:{v}")
        return " ".join(parts)

    async def run_inference_models(self) -> str:
        redis_client = db_manager.redis
        if not redis_client:
            return "Redis 연결이 비활성화되어 있습니다."

        sim_data = redis_client.get("temp:similar_devices")
        if not sim_data:
            return "유사 기기 데이터를 찾을 수 없습니다."
        similar_devices = json.loads(sim_data)

        # 원본 device_id (임시 컨텍스트 키에서 하나만 사용)
        device_id = None
        for key in redis_client.scan_iter("mcp:temp:device_context:*"):
            device_id = key.split(":")[-1]
            break
        if not device_id:
            return "원본 device_id를 찾을 수 없습니다."

        user_pattern = self._get_user_power_pattern(device_id)
        user_meta = self._get_user_metadata(device_id)
        base_pattern_24 = self._mean_base_pattern(user_pattern)

        results = []
        lines = ["[SIMULATION] 추론 실행:", f"- 원본 기기: {device_id}", f"- 시뮬레이션 대상: {len(similar_devices)}개", ""]

        for i, item in enumerate(similar_devices):
            pinfo = item["product_info"]
            new_w = float(pinfo.get("power_watts", 200))
            try:
                # 14x24 패턴 생성
                sim_pattern = self._replace_power_pattern(user_pattern, new_w)
                sim_meta = copy.deepcopy(user_meta)

                # 입력 생성
                sim_inputs = self._build_simulation_inputs(sim_pattern, sim_meta, device_id, pinfo)

                # 채널 인덱스(0..23)
                cat = (pinfo.get("category") or "etc").lower()
                ch_1based = appliance_slot_from_name(cat)
                ch_idx = ch_1based - 1

                # TFT 추론
                pred = self._run_tft_inference(
                    model_inputs=sim_inputs,
                    channel_idx=ch_idx,
                    base_pattern_24=base_pattern_24,
                    daily_meta=sim_meta,
                    sim_device_id=f"sim_{pinfo['product_id']}",
                )
                pred_list = pred.tolist() if hasattr(pred, "tolist") else list(pred)
                total_30 = float(sum(pred_list))
                avg_daily = total_30 / 30.0

                current_total = float(sum(sum(day) for day in user_pattern))
                current_avg = current_total / max(1, len(user_pattern))
                change_pct = ((avg_daily - current_avg) / current_avg * 100.0) if current_avg > 0 else 0.0

                from datetime import date, timedelta
                start_date = date.today() + timedelta(days=1)
                end_date = start_date + timedelta(days=29)

                cache_key = f"simulation:inference:{pinfo['product_id']}"
                data = {
                    "product_id": pinfo["product_id"],
                    "product_name": pinfo["product_name"],
                    "power_watts": new_w,
                    "predicted_30days_total": total_30,
                    "avg_daily_wh": avg_daily,
                    "change_percent": change_pct,
                    "efficiency_score": max(0.0, min(100.0, 100.0 - abs(change_pct))),
                    "similarity_score": item.get("similarity_score", 0.0),
                    "is_simulation": True,
                    "daily_wh": [float(x) for x in pred_list[:30]],
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat(),
                }
                redis_client.setex(cache_key, 1800, json.dumps(data, default=str))
                results.append(data)

                lines += [
                    f"{i+1}. {pinfo['product_name']} (ID: {pinfo['product_id']})",
                    f"   - 제품 전력: {new_w}W",
                    f"   - 예측 변화율: {change_pct:+.1f}%",
                    f"   - 효율 점수: {data['efficiency_score']:.1f}/100",
                    "",
                ]
            except Exception as e:
                logger.warning(f"[SIMULATION] 추론 실패 product_id={pinfo.get('product_id')}: {e}")
                continue

        redis_client.setex("temp:inference_results", 300, json.dumps(results, default=str))
        lines.append(f"총 {len(results)}개 제품 시뮬레이션 완료")
        return "\n".join(lines)

    def _build_simulation_inputs(
        self,
        simulation_pattern: List[List[float]],
        simulation_meta: Dict[str, Any],
        original_device_id: str | int,
        new_device_info: Dict[str, Any],
    ) -> Dict[str, np.ndarray]:
        # 활성 시간대 계산
        active_hours = self._get_active_hours(simulation_pattern)

        # 시뮬레이션 기기 메타 추가
        sim_device = {
            "name": (new_device_info.get("category") or "appliance").lower(),
            "deviceId": f"sim_{new_device_info['product_id']}",
            "energy_efficiency": new_device_info.get("energy_efficiency", 85.0),
            "active_inactive": active_hours,
        }

        meta = copy.deepcopy(simulation_meta)
        meta.setdefault("appliances", [])
        meta["appliances"] = meta["appliances"][:] + [sim_device]

        # 14일 분량의 59D 피처 생성
        feats = []
        static_51 = None
        for hourly_wh in simulation_pattern[-14:]:
            s51, d59 = map_daily_inputs_to_features(
                daily_meta=meta,
                device_id=sim_device["deviceId"],
                hourly_wh=hourly_wh,
            )
            feats.append(d59)
            if static_51 is None:
                static_51 = s51

        features = np.array(feats, dtype=np.float32)[None, None, :, :]  # (1,1,14,59)
        static_features = np.array(static_51, dtype=np.float32)[None, :]  # (1,51)

        # (선택) 입력 스케일 (VectorManager의 스케일러 재사용)
        features = vector_manager.scale_features(features)
        return {"features": features, "static_features": static_features}

    def _run_tft_inference(
        self,
        model_inputs: Dict[str, np.ndarray],
        channel_idx: Optional[int],
        base_pattern_24: np.ndarray,
        daily_meta: Dict[str, Any],
        sim_device_id: str,
    ) -> np.ndarray:
        """
        TFT 추론(롤링 30일) + 스케일/역스케일
        - model_inputs["features"] (1,1,14,59)  : 이미 스케일 적용됨
        - model_inputs["static_features"] (1,51)
        - base_pattern_24 : (24,) 합=1 분배 비율
        """
        import torch
        from pathlib import Path
        from models.multi_channel_tft_model import MultiChannelTemporalFusionTransformer

        device = torch.device("cuda:0" if torch.cuda.is_available() else "cpu")
        model_path = Path("ai-server/models/trained_tft_model.pth")
        if not model_path.exists():
            model_path = Path("models/trained_tft_model.pth")
            if not model_path.exists():
                logger.warning("TFT 모델 파일을 찾을 수 없음. 더미 예측 반환")
                return self._generate_dummy_prediction()

        ckpt = torch.load(model_path, map_location=device)
        state = ckpt.get("model_state_dict", ckpt)

        # pred_len 유추
        inferred_pred_len = None
        for k, v in state.items():
            if k.startswith("output_layers.0") and k.endswith("3.weight") and getattr(v, "ndim", 0) == 2:
                inferred_pred_len = int(v.shape[0])
                break
        pred_len = inferred_pred_len or 7

        model = MultiChannelTemporalFusionTransformer(
            num_channels=1,
            sequence_length=14,
            prediction_length=pred_len,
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

        # 입력
        window = np.asarray(model_inputs["features"], dtype=np.float32).copy()
        x_stat = torch.from_numpy(np.asarray(model_inputs["static_features"], np.float32)).to(device)

        remain = int(getattr(settings, "prediction_horizon_days", 30))
        outs: List[float] = []

        def _norm(p: np.ndarray) -> np.ndarray:
            s = float(p.sum())
            if s <= 1e-8:
                return np.ones(24, dtype=np.float32) / 24.0
            return (p / s).astype(np.float32)

        base = _norm(np.asarray(base_pattern_24, dtype=np.float32))

        while remain > 0:
            with torch.no_grad():
                x_feat = torch.from_numpy(window).to(device)
                y = model(x_feat, x_stat)  # (1,1,pred_len)
                y = y.squeeze().detach().cpu().numpy()  # (pred_len,) — 스케일된 타겟

            # 역스케일
            y = vector_manager.inverse_targets(y, channel_idx)

            take = min(pred_len, remain)
            outs.extend([float(v) for v in y[:take]])

            # 창 전진: 예측 일일합을 시간대 분배 → d59 생성 → 스케일 → 윈도우에 append
            for i in range(take):
                total_wh = max(float(y[i]), 0.0)
                hourly_wh = (base * total_wh).astype(np.float32).tolist()

                # 매일의 59D 재생성
                _, d59 = map_daily_inputs_to_features(daily_meta, sim_device_id, hourly_wh)
                next_row = np.asarray(d59, np.float32)[None, None, None, :]  # (1,1,1,59)
                next_row = vector_manager.scale_features(next_row)
                window = np.concatenate([window[:, :, 1:, :], next_row], axis=2)

            remain -= take

        return np.asarray(outs, dtype=np.float32)

    def _generate_dummy_prediction(self) -> np.ndarray:
        np.random.seed(42)
        base_daily = 2000.0
        variation = np.random.normal(0.0, 200.0, 30)
        return np.maximum(base_daily + variation, 500.0).astype(np.float32)

# ---------------------------
# FastAPI Router 정의 (이게 MCP Tool로 노출됨)
# ---------------------------
service = WattsUpService()
router = APIRouter(prefix="/mcp-tools", tags=["mcp-tools"])

@router.post(
    "/get_user_device_info_mongo",
    response_model=OutText,
    operation_id="get_user_device_info_mongo",
    summary="사용자 기기/윈도우 정보 조회",
    description="캐시된 메타데이터와 슬라이딩 윈도우 상태를 조회하고 MCP 파이프라인 컨텍스트도 캐시합니다.",
)
async def get_user_device_info_mongo(body: InGetUserDeviceInfo):
    text = await service.get_user_device_info_mongo(body.device_id)
    return OutText(text=text)

@router.post(
    "/get_products_from_mysql",
    response_model=OutText,
    operation_id="get_products_from_mysql",
    summary="MySQL products 조회",
)
async def get_products_from_mysql(body: InGetProducts):
    text = await service.get_products_from_mysql(limit=body.limit)
    return OutText(text=text)

@router.post(
    "/store_products_to_redis",
    response_model=OutText,
    operation_id="store_products_to_redis",
    summary="제품/임베딩 Redis 저장",
)
async def store_products_to_redis(body: InStoreProducts):
    text = await service.store_products_to_redis(products_data=body.products_data)
    return OutText(text=text)

@router.post(
    "/find_similar_devices_vector",
    response_model=OutText,
    operation_id="find_similar_devices_vector",
    summary="벡터 유사도 기반 유사 기기 탐색",
)
async def find_similar_devices_vector(body: InFindSimilar):
    text = await service.find_similar_devices_vector(
        user_device_info=body.user_device_info, limit=body.limit
    )
    return OutText(text=text)

@router.post(
    "/run_inference_models",
    response_model=OutText,
    operation_id="run_inference_models",
    summary="[SIM] TFT 예측 실행(30일 롤링)",
    description="유사 기기별 전력치로 시뮬레이션 입력을 구성해 TFT 예측을 수행하고 결과를 캐시합니다.",
)
async def run_inference_models(_: InRunInference):
    text = await service.run_inference_models()
    return OutText(text=text)

@router.post(
    "/select_best_recommendation",
    response_model=OutText,
    operation_id="select_best_recommendation",
    summary="종합 점수로 최적 기기 선택",
)
async def select_best_recommendation(_: InSelectBest):
    # Redis의 temp:inference_results 사용 → 최적 기기 선택
    try:
        redis_client = db_manager.redis
        if not redis_client:
            return OutText(text="Redis 연결이 비활성화되어 있습니다.")

        data = redis_client.get("temp:inference_results")
        if not data:
            return OutText(text="추론 결과를 찾을 수 없습니다.")
        results = json.loads(data)

        if not results:
            return OutText(text="추론 결과가 비어있습니다.")

        for r in results:
            r["combined_score"] = (
                r.get("efficiency_score", 0) * 0.5
                + r.get("similarity_score", 0) * 100 * 0.3
                + (100 - min(100, abs(r.get("change_percent", 0)))) * 0.2
            )
        best = max(results, key=lambda x: x.get("combined_score", 0))

        if best["change_percent"] < 0:
            rationale = f"전력 효율 {abs(best['change_percent']):.1f}% 절감 효과"
        else:
            rationale = f"성능 향상으로 {best['change_percent']:.1f}% 전력 증가"

        final_response = {
            "productId": best["product_id"],
            "score": best["combined_score"] / 100.0,
            "rationale": rationale,
        }
        redis_client.setex("mcp:final_recommendation", 300, json.dumps(final_response))
        lines = [
            "MCP Agent 최적 기기 선택:",
            "",
            f"최종 선택: {best['product_name']}",
            f"- 제품 ID: {best['product_id']}",
            f"- 추천 점수: {best['combined_score']/100:.2f}",
            f"- 전력 변화: {best['change_percent']:+.1f}%",
            f"- 효율 점수: {best['efficiency_score']:.1f}/100",
            f"- 유사도: {best['similarity_score']:.3f}",
            "",
            f"추천 근거: {rationale}",
        ]
        return OutText(text="\n".join(lines))
    except Exception as e:
        logger.error(f"최적 기기 선택 오류: {e}")
        return OutText(text=f"오류 발생: {e}")

@router.post(
    "/get_final_recommendation",
    response_model=OutJSON,
    operation_id="get_final_recommendation",
    summary="최종 추천 결과(JSON) 반환(+Mongo 저장)",
)
async def get_final_recommendation():
    try:
        redis_client = db_manager.redis
        if not redis_client:
            return OutJSON(data={"error": "Redis 연결이 비활성화되어 있습니다."})

        final_rec = redis_client.get("mcp:final_recommendation")
        if not final_rec:
            return OutJSON(data={"error": "최종 추천 결과를 찾을 수 없습니다."})
        final_data = json.loads(final_rec)
        product_id = final_data.get("productId")

        inf_key = f"simulation:inference:{product_id}"
        inf_data = redis_client.get(inf_key)

        if inf_data:
            inf = json.loads(inf_data)

            # device_id 찾기
            device_id = None
            for key in redis_client.scan_iter("mcp:temp:device_context:*"):
                device_id = key.split(":")[-1]
                break

            if device_id:
                from datetime import date, timedelta
                start_date = date.today() + timedelta(days=1)
                daily_preds = {}
                for i, wh in enumerate(inf.get("daily_wh", [])[:30]):
                    d = start_date + timedelta(days=i)
                    daily_preds[d.isoformat()] = float(wh)

                # Mongo 문서
                recommendation_doc = {
                    "device_id": str(device_id),
                    "product_id": product_id,
                    "product_name": inf.get("product_name"),
                    "userId": f"user_{device_id}",  # TODO: 실제 사용자 ID로 교체
                    "recommendation_type": "replacement",
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                    "model": {
                        "name": "MultiChannelTFT",
                        "version": "v1",
                        "prediction_length": 30,
                        "simulation": True,
                    },
                    "horizon_days": 30,
                    "start_date": inf.get("start_date"),
                    "end_date": inf.get("end_date"),
                    "days": daily_preds,
                    "metrics": {
                        "total_predicted_wh": inf.get("predicted_30days_total"),
                        "avg_daily_wh": inf.get("avg_daily_wh"),
                        "change_percent": inf.get("change_percent"),
                        "efficiency_score": inf.get("efficiency_score"),
                        "similarity_score": inf.get("similarity_score"),
                        "combined_score": final_data.get("score", 0) * 100,
                    },
                    "original_power_watts": 200,  # TODO: 실제 현재 기기 전력
                    "new_power_watts": inf.get("power_watts"),
                    "rationale": final_data.get("rationale"),
                }

                try:
                    from app.databases.database_mongo import upsert_device_recommendation
                    saved_key = await upsert_device_recommendation(recommendation_doc)
                    if saved_key:
                        final_data["mongodb_saved"] = True
                        final_data["mongodb_key"] = saved_key
                        final_data["daily_predictions_count"] = len(daily_preds)
                    else:
                        final_data["mongodb_saved"] = False
                except Exception as e:
                    logger.error(f"MongoDB 저장 오류: {e}")
                    final_data["mongodb_saved"] = False
                    final_data["mongodb_error"] = str(e)

        return OutJSON(data=final_data)
    except Exception as e:
        logger.error(f"최종 추천 처리 오류: {e}")
        return OutJSON(data={"error": str(e)})
