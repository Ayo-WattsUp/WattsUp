# app/services/state.py
from __future__ import annotations
from app.services.sliding_window_store import SlidingWindowStore
from app.services.inference_service import InferenceService

# 앱 전역에서 재사용할 싱글톤들
window_store = SlidingWindowStore(window_days=14)
inference_service = InferenceService(window_store)
