# ai_server/app/services/inference_service.py
from __future__ import annotations
import os
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime, timedelta

import numpy as np
import torch
import torch.nn as nn

from config import settings
from app.services.sliding_window import SlidingWindowStore, DailyPowerSample  # 네가 가진 sliding_window.py
from app.services.feature_mapper import (
    map_daily_inputs_to_features,
    _pick_channel_index_by_name,    # 채널 인덱스(1~24) 추정용
)
from app.models.multi_channel_tft_model import MultiChannelTemporalFusionTransformer  # 네가 제공한 모델 파일
# ↑ 모델 파일 경로는 네 프로젝트 구조에 맞춰 import 경로를 맞춰줘

# 저장(업서트) 리포지토리 (너가 만든 저장 모듈로 교체)
# 예: from app.repositories.mongo_forecast_repo import forecast_repo
# 여기서는 함수 시그니처만 가정해서 사용함.
class _FakeForecastRepo:
    def upsert_by_device(self, doc: Dict) -> None:
        # 여기에 실제 Mongo 저장 로직을 연결해
        pass

forecast_repo = _FakeForecastRepo()


# ------------------------------------
# 하이퍼 파라미터 (학습 시와 일치)
# ------------------------------------
NUM_CHANNELS = 24
SEQ_LEN = 14
PRED_LEN = 30
FEATURE_DIM = 59
STATIC_DIM = 51

DEVICE = "cpu"  # CPU 추론


@dataclass
class HouseDailyMeta:
    """
    하루짜리 메타(질문에서 합의한 JSON 포맷)
    {
      "houseId": "...",
      "houseType": 0|1|2,
      "appliances": [
         {"name": "...", "deviceId": "...", "power_consumption": ..., "energy_efficiency": ..., "active_inactive": [..]}
      ],
      "temperature": float, "windchill": float, "humidity": float
    }
    """
    raw: Dict

    @property
    def house_id(self) -> str:
        return str(self.raw.get("houseId"))

    @property
    def appliances(self) -> List[Dict]:
        return list(self.raw.get("appliances") or [])

    def first_static_device(self) -> Optional[Dict]:
        """
        학습 시 'static_features'는 윈도우에서 '첫 채널의 첫날' 데이터를 사용했음.
        추론에서도 같은 규칙을 '가장 낮은 채널 인덱스에 매핑되는 기기'를 선택하는 방식으로 재현.
        """
        if not self.appliances:
            return None
        # 채널 인덱스(1..24) 기준으로 정렬
        with_idx = []
        for ap in self.appliances:
            ch_idx = _pick_channel_index_by_name(ap.get("name", ""))
            with_idx.append((ch_idx, ap))
        with_idx.sort(key=lambda x: x[0])  # 가장 낮은 채널 인덱스 우선
        return with_idx[0][1] if with_idx else None


class PowerModelService:
    """
    모델 로더 + 추론 래퍼
    """
    def __init__(self):
        self.model: Optional[nn.Module] = None
        self.is_loaded = False

    def load_model(self) -> bool:
        """
        학습 때와 동일한 구조로 모델을 만들고 체크포인트 로드.
        - 구조 파라미터(NUM_CHANNELS, SEQ_LEN, PRED_LEN, FEATURE_DIM, STATIC_DIM)는 반드시 학습과 동일해야 함.
        """
        try:
            model = MultiChannelTemporalFusionTransformer(
                num_channels=NUM_CHANNELS,
                sequence_length=SEQ_LEN,
                prediction_length=PRED_LEN,
                feature_dim=FEATURE_DIM,
                static_feature_dim=STATIC_DIM,
                hidden_size=64,          # 학습 때 사용한 값으로 맞춰야 함
                num_heads=4,             # 학습 때 사용한 값
                num_layers=2,            # 학습 때 사용한 값
                dropout=0.1,
            )
            model.eval()
            # 체크포인트 로드
            ckpt_path = os.path.join(settings.model_path or ".", settings.model_name or "model.ckpt")
            if os.path.exists(ckpt_path):
                state = torch.load(ckpt_path, map_location=DEVICE)
                # 학습 저장 형식에 맞춰 로드
                if isinstance(state, dict) and "model_state_dict" in state:
                    model.load_state_dict(state["model_state_dict"])
                else:
                    model.load_state_dict(state)
            else:
                # 체크포인트가 없으면 그대로(가중치 랜덤) — 실제 환경에서는 예외 처리 권장
                print(f"[WARN] checkpoint not found: {ckpt_path}")

            self.model = model.to(DEVICE)
            self.is_loaded = True
            print("[PowerModelService] model loaded")
            return True
        except Exception as e:
            print(f"[PowerModelService] load_model error: {e}")
            self.is_loaded = False
            self.model = None
            return False

    @torch.no_grad()
    def predict(self, features: torch.Tensor, static_features: torch.Tensor) -> np.ndarray:
        """
        입력:
          features:        (B, C, L, D) = (1, 24, 14, 59)
          static_features: (B, S)       = (1, 51)
        출력:
          yhat:            (B, C, PRED_LEN) → numpy
        """
        assert self.is_loaded and self.model is not None, "model not loaded"
        features = features.to(DEVICE)
        static_features = static_features.to(DEVICE)
        out = self.model(features, static_features)  # (1, 24, 30)
        return out.cpu().numpy()


power_model_service = PowerModelService()  # 싱글톤처럼 써도 됨


class InferenceService:
    """
    - 하루 1회 수집된 '하우스 메타 + 장치별(24채널) 하루 전력(24개 시간대)'을
      슬라이딩 윈도우(14일)에 누적.
    - 윈도우가 준비되면 학습 때와 같은 규칙으로 텐서를 구성해 모델 추론.
    - 결과를 장치(채널) 단위로 30일 예측하여 Mongo에 업서트.
    """
    def __init__(self, window_store: SlidingWindowStore):
        self.win_store = window_store

    # -------------------------
    # (A) 채널 슬롯 배치
    # -------------------------
    def _assign_devices_to_channels(self, daily_meta: HouseDailyMeta) -> Dict[int, Dict]:
        """
        채널 1..24 슬롯에 오늘 메타의 기기를 배치.
        - 동일 채널 인덱스에 다수 매핑되면 첫번째만 사용(경고 출력).
        - 반환: { ch_idx(1..24): appliance_dict }
        """
        assigned: Dict[int, Dict] = {}
        for ap in (daily_meta.appliances or []):
            ch_idx = _pick_channel_index_by_name(ap.get("name", ""))
            if ch_idx < 1 or ch_idx > NUM_CHANNELS:
                ch_idx = NUM_CHANNELS  # 기타
            if ch_idx in assigned:
                # 충돌 시 첫 아이템 유지(학습 일관성 우선). 로그만 남김.
                print(f"[Inference] duplicate mapping on ch{ch_idx:02d}, keep first: {assigned[ch_idx].get('deviceId')} / skip: {ap.get('deviceId')}")
                continue
            assigned[ch_idx] = ap
        return assigned

    # -------------------------
    # (B) static(51) 구성
    # -------------------------
    def _build_static_51(self, daily_meta: HouseDailyMeta) -> List[float]:
        """
        학습 시 'static_features'는 '윈도우의 첫 채널 첫날' 데이터로 채웠음.
        추론에서도 동일하게 '가장 낮은 채널에 매핑된 기기'를 대표로 사용.
        (실제 구현은 feature_mapper.map_daily_inputs_to_features를 통해 추출하는데
         그 함수는 일일 59도 함께 뽑으므로, 여기서는 기기를 고르고 다시 한 번 만드는 방식으로 구현)
        """
        # 대표 기기(가장 낮은 채널 인덱스) 선택
        rep = daily_meta.first_static_device()
        # 대표가 없으면 더미로(기타)
        dummy_ap = rep or {"name": "기타", "deviceId": "dummy", "energy_efficiency": -1.0, "active_inactive": []}
        # 하루 시계열은 dummy(0 24개)로 줘도 static_51을 얻을 수 있음
        static_51, _ = map_daily_inputs_to_features(
            daily_meta=daily_meta.raw,
            device_id=str(dummy_ap.get("deviceId", "dummy")),
            hourly_wh=[0.0]*24,
        )
        return static_51

    # -------------------------
    # (C) (1,24,14,59) 텐서 구성
    # -------------------------
    def _build_features_tensor(
        self,
        daily_meta: HouseDailyMeta,
        channel_to_appliance: Dict[int, Dict],
    ) -> Tuple[torch.Tensor, List[Optional[str]], List[str]]:
        """
        반환:
          features: (1, 24, 14, 59)
          device_ids: 길이 24 (채널 슬롯별 연결된 deviceId 또는 None)
          last_days:  길이 24 (각 채널 윈도우의 마지막 날짜 문자열; 없으면 "")
        """
        C, L, D = NUM_CHANNELS, SEQ_LEN, FEATURE_DIM
        features = np.zeros((C, L, D), dtype=np.float32)
        device_ids: List[Optional[str]] = [None]*C
        last_days: List[str] = [""]*C

        # 채널 1..24 순회
        for c in range(1, C+1):
            ap = channel_to_appliance.get(c)
            if ap is None:
                # 장치 없는 채널(제로 채움)
                continue

            dev_id = str(ap.get("deviceId"))
            device_ids[c-1] = dev_id

            # 슬라이딩 윈도우에서 최근 14일 get
            wnd_list = self.win_store.get_window(dev_id)
            if not wnd_list or len(wnd_list) < L:
                # 준비 안되면 제로(학습과 동일하게 결측은 제로 패딩)
                continue

            # 윈도우의 마지막 날짜
            last_days[c-1] = wnd_list[-1].day

            # 최근 14일에 대해 일일 59피처 생성
            day_feats: List[List[float]] = []
            for sample in wnd_list:  # DailyPowerSample
                _, daily_59 = map_daily_inputs_to_features(
                    daily_meta=daily_meta.raw,
                    device_id=dev_id,
                    hourly_wh=sample.hourly_wh,
                )
                day_feats.append(daily_59)

            features[c-1, :, :] = np.asarray(day_feats, dtype=np.float32)

        # 배치 차원 추가 -> (1,24,14,59)
        features_t = torch.from_numpy(features).unsqueeze(0)  # float32
        return features_t, device_ids, last_days

    # -------------------------
    # (D) 예측 결과를 Mongo 문서로 변환
    # -------------------------
    def _make_forecast_doc(
        self,
        device_id: str,
        house_id: str,
        device_name: str,
        start_date_str: str,
        yhat: np.ndarray,   # shape (30,)
        model_name: str = "MultiChannelTFT",
        model_version: str = "v1",
    ) -> Dict:
        """
        질문에서 합의한 Mongo 스키마로 포맷
        """
        start_date = datetime.strptime(start_date_str, "%Y-%m-%d").date() + timedelta(days=1)
        days_map = {}
        for i in range(PRED_LEN):
            d = start_date + timedelta(days=i)
            days_map[d.isoformat()] = float(yhat[i])

        return {
            "device_id": device_id,
            "userId": house_id,
            "name": device_name,
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "model": {"name": model_name, "version": model_version, "prediction_length": PRED_LEN},
            "horizon_days": PRED_LEN,
            "start_date": (start_date).isoformat(),
            "end_date": (start_date + timedelta(days=PRED_LEN-1)).isoformat(),
            "days": days_map,
        }

    # -------------------------
    # (E) 하우스 1곳에 대한 전체 파이프라인
    # -------------------------
    def run_for_house(
        self,
        daily_meta_payload: Dict,
    ) -> List[Dict]:
        """
        입력: 하루치 메타(모든 사용자 중 '한 가구'의 오늘 메타)
        절차:
          1) 채널 슬롯 배치(1..24)
          2) static_51 구성(대표 기기 = 가장 낮은 채널)
          3) (1,24,14,59) 구성
          4) 모델 추론 → (1,24,30)
          5) 각 채널 슬롯에 실제 장치가 있고, 윈도우가 준비된 경우만 Mongo 업서트
        반환: 업서트한 문서 리스트
        """
        if not power_model_service.is_loaded:
            ok = power_model_service.load_model()
            if not ok:
                raise RuntimeError("model load failed")

        daily_meta = HouseDailyMeta(daily_meta_payload)

        # 1) 채널 슬롯 배치
        channel_assign = self._assign_devices_to_channels(daily_meta)  # {ch_idx: appliance_dict}

        # 2) static(51)
        static_51 = self._build_static_51(daily_meta)
        static_t = torch.from_numpy(np.asarray(static_51, dtype=np.float32).reshape(1, -1))  # (1,51)

        # 3) (1,24,14,59)
        features_t, device_ids, last_days = self._build_features_tensor(daily_meta, channel_assign)

        # 준비 여부 체크: 한 채널이라도 14일이 준비되면 추론 수행
        ready_any = any(ld for ld in last_days)
        if not ready_any:
            # 아무 채널도 14일이 안 모였다면 스킵
            print("[Inference] no ready channel (14-day window) — skipped")
            return []

        # 4) 모델 추론
        yhat_all = power_model_service.predict(features_t, static_t)  # (1,24,30)
        yhat_all = yhat_all[0]  # (24,30)

        # 5) 채널별 문서 생성 & 업서트
        saved_docs: List[Dict] = []
        for c in range(NUM_CHANNELS):
            dev_id = device_ids[c]
            if not dev_id:
                continue
            last_day = last_days[c]
            if not last_day:
                # 이 채널은 윈도우 미충족
                continue

            ap = channel_assign.get(c+1, {})
            device_name = ap.get("name", "기타")

            yhat_c = yhat_all[c]  # (30,)
            doc = self._make_forecast_doc(
                device_id=dev_id,
                house_id=daily_meta.house_id,
                device_name=device_name,
                start_date_str=last_day,
                yhat=yhat_c,
            )

            # Mongo 업서트(완전 덮어쓰기)
            forecast_repo.upsert_by_device(doc)
            saved_docs.append(doc)

        return saved_docs
