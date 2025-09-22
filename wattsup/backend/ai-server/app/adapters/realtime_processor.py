# """
# 실시간 데이터 처리 및 (옵셔널) 모델 추론
# - RealTimeData / ModelInferenceResult 를 app.schemas 에서 가져오고,
#   없으면 간단한 fallback Pydantic 모델을 정의.
# - DB 엔진이 없으면 저장 단계는 자동으로 skip.
# - 외부 power_model 이 없으면 간단한 더미 추론으로 대체.
# """
# from __future__ import annotations

# import logging
# import json
# import threading
# import time
# from dataclasses import dataclass
# from datetime import datetime
# from queue import Queue, Empty
# from typing import Dict, List, Any, Optional

# logger = logging.getLogger(__name__)

# # ---------------------------------------------------------------------
# # Schemas import (with fallback)
# # ---------------------------------------------------------------------
# try:
#     # 새 구조 (권장)
#     from app.schemas import RealTimeData, ModelInferenceResult  # type: ignore
# except Exception:
#     try:
#         # 예전 구조(models.py)에 있을 수도 있음
#         from models import RealTimeData, ModelInferenceResult  # type: ignore
#     except Exception:
#         # 최후의 수단: 최소 필드만 갖춘 Fallback 정의
#         from pydantic import BaseModel

#         class RealTimeData(BaseModel):
#             user_id: str
#             device_id: str
#             timestamp: datetime
#             active_power: float
#             voltage: float
#             current: float
#             power_factor: float

#         class ModelInferenceResult(BaseModel):
#             user_id: str
#             device_id: str
#             timestamp: datetime
#             predicted_power: float
#             predicted_efficiency: float
#             confidence_score: float
#             feature_importance: Dict[str, float]

# # ---------------------------------------------------------------------
# # Optional power_model import
# # ---------------------------------------------------------------------
# # try:
# #     # 예전 경로
# #     from app.adapters.ml_model import power_model  # type: ignore
# # except Exception:
# #     power_model = None  # 없으면 더미 추론으로 대체
# power_model = None  # 없으면 더미 추론으로 대체

# # ---------------------------------------------------------------------
# # Optional DB manager (없으면 저장 skip)
# # ---------------------------------------------------------------------
# try:
#     from app.databases.database import db_manager  # type: ignore
# except Exception:
#     db_manager = None

# # ---------------------------------------------------------------------
# # Processor
# # ---------------------------------------------------------------------
# @dataclass
# class ProcessingConfig:
#     """실시간 처리 설정"""
#     batch_size: int = 100
#     processing_interval: float = 1.0  # 초
#     max_queue_size: int = 10000
#     enable_persistence: bool = True   # 엔진 없으면 자동으로 skip


# class RealTimeDataProcessor:
#     """실시간 데이터 처리기"""

#     def __init__(self, config: ProcessingConfig | None = None):
#         self.config = config or ProcessingConfig()
#         self.data_queue: "Queue[RealTimeData]" = Queue(maxsize=self.config.max_queue_size)
#         self.is_running = False
#         self.processing_thread: Optional[threading.Thread] = None
#         self.user_stats: Dict[str, Dict[str, Any]] = {}

#     def start(self):
#         if self.is_running:
#             logger.warning("실시간 처리가 이미 실행 중입니다.")
#             return
#         self.is_running = True
#         self.processing_thread = threading.Thread(target=self._processing_loop, daemon=True)
#         self.processing_thread.start()
#         logger.info("실시간 데이터 처리 시작")

#     def stop(self):
#         self.is_running = False
#         if self.processing_thread:
#             self.processing_thread.join(timeout=5.0)
#         logger.info("실시간 데이터 처리 중지")

#     def add_data(self, data: "RealTimeData"):
#         """실시간 데이터 추가"""
#         try:
#             self.data_queue.put_nowait(data)
#         except Exception:
#             uid = getattr(data, "user_id", "?")
#             logger.warning(f"데이터 큐가 가득참. 데이터 드롭: {uid}")

#     def _processing_loop(self):
#         batch: List[RealTimeData] = []
#         last_process_time = time.time()

#         while self.is_running:
#             try:
#                 try:
#                     item = self.data_queue.get_nowait()
#                     batch.append(item)
#                 except Empty:
#                     pass

#                 now = time.time()
#                 if (len(batch) >= self.config.batch_size) or (
#                     batch and now - last_process_time >= self.config.processing_interval
#                 ):
#                     if batch:
#                         self._process_batch(batch)
#                         batch = []
#                         last_process_time = now

#                 time.sleep(0.01)
#             except Exception as e:
#                 logger.exception(f"실시간 처리 루프 오류: {e}")
#                 time.sleep(0.1)

#     def _process_batch(self, batch: List[RealTimeData]):
#         try:
#             logger.info(f"배치 처리 시작: {len(batch)}개 데이터")
#             user_groups: Dict[str, List[RealTimeData]] = {}
#             for d in batch:
#                 user_groups.setdefault(d.user_id, []).append(d)

#             for user_id, items in user_groups.items():
#                 self._process_user_data(user_id, items)

#             logger.info(f"배치 처리 완료: {len(batch)}개 데이터")
#         except Exception as e:
#             logger.exception(f"배치 처리 오류: {e}")

#     def _process_user_data(self, user_id: str, items: List[RealTimeData]):
#         try:
#             self._update_user_stats(user_id, items)
#             for d in items:
#                 result = self._run_model_inference(d)
#                 if result and self.config.enable_persistence:
#                     self._save_inference_result(result)
#         except Exception as e:
#             logger.exception(f"사용자 {user_id} 데이터 처리 오류: {e}")

#     def _update_user_stats(self, user_id: str, items: List[RealTimeData]):
#         st = self.user_stats.setdefault(
#             user_id,
#             {"total_power": 0.0, "data_count": 0, "last_update": datetime.now(), "devices": set()},
#         )
#         for d in items:
#             st["total_power"] += float(d.active_power)
#             st["data_count"] += 1
#             st["devices"].add(d.device_id)
#         st["last_update"] = datetime.now()

#     def _run_model_inference(self, d: RealTimeData) -> Optional[ModelInferenceResult]:
#         """
#         실시간 단건 추론 (모델이 없으면 더미 로직)
#         """
#         try:
#             # 모델이 있고 predict가 있으면 사용
#             if power_model and hasattr(power_model, "predict"):
#                 features = {
#                     "active_power": float(d.active_power),
#                     "voltage": float(d.voltage),
#                     "current": float(d.current),
#                     "power_factor": float(d.power_factor),
#                     "hour": int(d.timestamp.hour),
#                     "day_of_week": int(d.timestamp.weekday()),
#                     "month": int(d.timestamp.month),
#                     "temperature": 20.0,  # TODO: 외부 API 연결 시 주입
#                     "humidity": 50.0,
#                 }
#                 # pred_power, pred_eff, feat_imp = power_model.predict(features)
#                 # 더미 추론으로 대체
#                 pred_power = float(d.active_power) * 0.95
#                 pred_eff = 0.90
#                 feat_imp = {name: 1.0/len(features) for name in features.keys()}
#             else:
#                 # 더미 추론
#                 pred_power = float(d.active_power) * 0.95
#                 pred_eff = 0.90
#                 feat_imp = {"active_power": 0.7, "voltage": 0.1, "current": 0.1, "power_factor": 0.1}

#             # 간단한 confidence 계산
#             ap = max(float(d.active_power), 1e-6)
#             confidence = float(max(0.0, min(1.0, 1.0 - abs(ap - pred_power) / ap)))

#             return ModelInferenceResult(
#                 user_id=d.user_id,
#                 device_id=d.device_id,
#                 timestamp=d.timestamp,
#                 predicted_power=float(pred_power),
#                 predicted_efficiency=float(pred_eff),
#                 confidence_score=confidence,
#                 feature_importance={k: float(v) for k, v in (feat_imp or {}).items()},
#             )
#         except Exception as e:
#             logger.exception(f"모델 추론 오류: {e}")
#             return None

#     def _save_inference_result(self, result: ModelInferenceResult):
#         """
#         SQL 엔진이 없으면 조용히 skip.
#         """
#         try:
#             if not db_manager or not getattr(db_manager, "engine", None):
#                 # SQL 비활성: 저장 생략
#                 return

#             payload = {
#                 "user_id": result.user_id,
#                 "device_id": result.device_id,
#                 "timestamp": result.timestamp,
#                 "predicted_power": result.predicted_power,
#                 "predicted_efficiency": result.predicted_efficiency,
#                 "confidence_score": result.confidence_score,
#                 "feature_importance": json.dumps(result.feature_importance, ensure_ascii=False),
#             }
#             db_manager.save_model_inference(payload)
#         except Exception as e:
#             logger.exception(f"추론 결과 저장 오류: {e}")

#     def get_user_stats(self, user_id: str) -> Optional[Dict[str, Any]]:
#         s = self.user_stats.get(user_id)
#         if not s:
#             return None
#         out = dict(s)
#         out["devices"] = list(s["devices"])
#         return out

#     def get_processing_status(self) -> Dict[str, Any]:
#         return {
#             "is_running": self.is_running,
#             "queue_size": self.data_queue.qsize(),
#             "active_users": len(self.user_stats),
#             "total_processed": sum(v["data_count"] for v in self.user_stats.values()),
#         }


# class RealTimeDataCollector:
#     """실시간 데이터 수집기 (시뮬레이션용)"""

#     def __init__(self, processor: RealTimeDataProcessor):
#         self.processor = processor
#         self.is_running = False
#         self.collection_thread: Optional[threading.Thread] = None

#     def start_simulation(self, user_ids: List[str], devices_per_user: int = 3):
#         if self.is_running:
#             return
#         self.is_running = True
#         self.collection_thread = threading.Thread(
#             target=self._simulation_loop, args=(user_ids, devices_per_user), daemon=True
#         )
#         self.collection_thread.start()
#         logger.info(f"시뮬레이션 데이터 수집 시작: {len(user_ids)}명 사용자")

#     def stop_simulation(self):
#         self.is_running = False
#         if self.collection_thread:
#             self.collection_thread.join(timeout=2.0)
#         logger.info("시뮬레이션 데이터 수집 중지")

#     def _simulation_loop(self, user_ids: List[str], devices_per_user: int):
#         import random

#         while self.is_running:
#             try:
#                 now = datetime.now()
#                 for uid in user_ids:
#                     for idx in range(devices_per_user):
#                         d = RealTimeData(
#                             user_id=uid,
#                             device_id=f"device_{idx}",
#                             timestamp=now,
#                             active_power=random.uniform(100, 2000),
#                             voltage=random.uniform(210, 230),
#                             current=random.uniform(0.5, 10.0),
#                             power_factor=random.uniform(0.8, 1.0),
#                         )
#                         self.processor.add_data(d)
#                 time.sleep(1.0)
#             except Exception as e:
#                 logger.exception(f"시뮬레이션 루프 오류: {e}")
#                 time.sleep(1.0)


# # 전역 인스턴스
# realtime_processor = RealTimeDataProcessor()
# data_collector = RealTimeDataCollector(realtime_processor)
