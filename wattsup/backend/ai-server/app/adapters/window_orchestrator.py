'''
슬라이딩 윈도우 관리
윈도우 준비되면 모델 입력 텐서(B=1, C=1, L=14, D=59) 빌드
'''

from __future__ import annotations
from typing import Dict, List, Optional, Callable, Tuple
from collections import defaultdict, OrderedDict
import numpy as np

from app.services.sliding_window_store import SlidingWindowStore, DailyPowerSample
from app.adapters.feature_mapper import map_daily_inputs_to_features

class FeatureWindowStore:
    """
    디바이스별로 '일일 59차원' 피처를 날짜 키로 저장.
    (슬라이딩 윈도우 크기는 SlidingWindowStore에 의해 관리되므로 여기선 관리 X)
    """
    def __init__(self):
        # device_id -> OrderedDict[day->List[float](len=59)]
        self._seq: Dict[str, "OrderedDict[str, List[float]]"] = defaultdict(OrderedDict)
        # device_id -> List[float](len=51), 처음 저장된 값을 캐시(변경 필요시 갱신 가능)
        self._static: Dict[str, List[float]] = {}

    def upsert_day_seq(self, device_id: str, day: str, daily_59: List[float]):
        od = self._seq[device_id]
        od[day] = daily_59

    def set_static(self, device_id: str, static_51: List[float]):
        self._static[device_id] = static_51

    def get_static(self, device_id: str) -> Optional[List[float]]:
        return self._static.get(device_id)

    def get_days(self, device_id: str) -> List[str]:
        return list(self._seq.get(device_id, {}).keys())

    def get_seq_window(self, device_id: str, days: List[str]) -> np.ndarray:
        """
        주어진 days(정렬된 최근 14일 등)에 맞춰 (L, 59) 배열 반환.
        해당 날짜가 없으면 예외.
        """
        od = self._seq.get(device_id, {})
        feats = []
        for d in days:
            if d not in od:
                raise KeyError(f"[FeatureWindowStore] device {device_id} missing day {d}")
            feats.append(od[d])
        arr = np.asarray(feats, dtype=float)  # (L, 59)
        return arr


class WindowOrchestrator:
    """
    - 하루치 스마트싱스 시계열(24) + 일간 사용자 메타(json)를 받아
      -> 슬라이딩 윈도우(14일) 갱신
      -> 학습 시 피처 스키마(59/51)로 변환 및 보관
      -> 윈도우가 준비되면 on_ready 콜백으로 (features, static_features) 텐서 제공
    """
    def __init__(self, window_days: int = 14):
        self.win_store = SlidingWindowStore(window_days=window_days)
        self.feat_store = FeatureWindowStore()
        self.window_days = int(window_days)
        self._ready_callbacks: List[Callable[[str, Dict[str, np.ndarray]], None]] = []

    def register_ready_callback(self, cb: Callable[[str, Dict[str, np.ndarray]], None]):
        """콜백 시그니처: (device_id, inputs_dict) -> None"""
        self._ready_callbacks.append(cb)

    def push_daily(
        self,
        device_id: str,
        day: str,                       # 'YYYY-MM-DD'
        hourly_wh: List[float],         # 길이 24
        daily_meta_json: Dict           # 질문에서 제시한 하루 메타 JSON
    ) -> Dict[str, object]:
        """
        하루치 데이터를 넣고, 윈도우가 준비되면 콜백 실행.
        반환: 상태 요약(dict)
        """
        # 1) 슬라이딩 윈도우(원시 전력) 갱신
        win_info = self.win_store.push_day(device_id, day, hourly_wh)

        # 2) 메타 매핑 → (static_51, daily_59)
        static_51, daily_59 = map_daily_inputs_to_features(
            daily_meta=daily_meta_json,
            device_id=device_id,
            hourly_wh=hourly_wh
        )
        # 정적/일일 저장
        if self.feat_store.get_static(device_id) is None:
            self.feat_store.set_static(device_id, static_51)
        else:
            # 필요 시 매일 static 갱신하고 싶다면 다음 줄 주석 해제
            # self.feat_store.set_static(device_id, static_51)
            pass
        self.feat_store.upsert_day_seq(device_id, day, daily_59)

        # 3) 준비되면 콜백 발화
        if win_info["ready"]:
            inputs = self.build_model_inputs(device_id)  # np arrays
            for cb in self._ready_callbacks:
                try:
                    cb(device_id, inputs)
                except Exception as e:
                    # 콜백 에러는 전체 파이프라인 막지 않음
                    print(f"[WindowOrchestrator] callback error for {device_id}: {e}")

        return {
            "device_id": device_id,
            "day": day,
            "window_ready": win_info["ready"],
            "window_size": win_info["window_days"],
            "window_days": win_info["latest_days"],
        }

    def build_model_inputs(self, device_id: str) -> Dict[str, np.ndarray]:
        """
        모델 입력 텐서 구성:
          - features: (1, 1, 14, 59)
          - static_features: (1, 51)
        """
        # 최근 14일 날짜 가져오기 (SlidingWindow 기준)
        days_sorted = self.win_store._get_or_create(device_id).get_days()[-self.window_days:]
        if len(days_sorted) < self.window_days:
            raise RuntimeError(f"[build_model_inputs] device {device_id} not ready (have {len(days_sorted)})")

        # (L,59) → (1,1,L,59)
        seq_L59 = self.feat_store.get_seq_window(device_id, days_sorted)  # (14,59)
        features = seq_L59[None, None, :, :]                              # (1,1,14,59)

        # (51,) → (1,51)
        static_51 = self.feat_store.get_static(device_id)
        if static_51 is None:
            raise RuntimeError(f"[build_model_inputs] static features missing for {device_id}")
        static_features = np.asarray(static_51, dtype=float)[None, :]     # (1,51)

        return {
            "features": features,
            "static_features": static_features,
            "days": days_sorted  # 참고용
        }
