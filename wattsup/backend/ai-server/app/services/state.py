# app/services/state.py
from __future__ import annotations
import logging

from app.services.sliding_window_store import SlidingWindowStore
from app.services.inference_service import InferenceService
from app.core.config import settings

logger = logging.getLogger(__name__)

# 앱 전역에서 재사용할 싱글톤들
window_store = SlidingWindowStore(window_days=14)

try:
    inference_service = InferenceService(
        window_store=window_store,                 # ← 키워드 인자로 전달
        model_path=settings.model_path,            # .env의 MODEL_PATH
        model_name=settings.model_name,            # .env의 MODEL_NAME
        device="cpu",                              # 필요 시 "cuda" 등
    )
    logger.info("InferenceService initialized.")
except Exception as e:
    logger.exception(f"Failed to init InferenceService: {e}")
    # 최소한의 더미라도 만들어두면, import 단계에서 죽지 않음
    inference_service = InferenceService(window_store=window_store, device="cpu")
