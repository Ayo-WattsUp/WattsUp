# services/inference_service.py
from __future__ import annotations
import os
import logging
from typing import Dict, List, Tuple, Optional

import torch
import numpy as np

from app.core.config import settings
# 아키텍처 클래스 (학습 때 사용한 것과 동일한 파일/클래스명이어야 함)
from models.multi_channel_tft_model import MultiChannelTemporalFusionTransformer

# 학습 때와 동일한 피처 매핑 로직
from app.adapters.feature_mapper import (
    map_daily_inputs_to_features,      # (static_51, daily_59) 생성
    appliance_slot_from_name,       # 이름→채널(1..24)
)

logger = logging.getLogger(__name__)

# 고정 하이퍼파라미터 (학습과 동일해야 함)
NUM_CHANNELS = 24
SEQ_LEN      = 14
PRED_LEN     = 30
FEAT_D       = 59
STATIC_D     = 51

class InferenceService:
    """
    - 서버 구동 시 1회 모델 로드
    - '가구 단위'로 24채널 동시 추론
    - 슬라이딩 윈도우(각 디바이스별 14일×24h)를 받아서 모델 입력으로 매핑
    """

    def __init__(
        self,
        model_path: Optional[str] = None,
        model_name: Optional[str] = None,
        device: str = "cpu",
        hidden_size: int = 64,
        num_heads: int = 4,
        num_layers: int = 2,
        dropout: float = 0.1,
    ) -> None:
        self.model_path = model_path or settings.model_path
        self.model_name = model_name or settings.model_name
        self.device = torch.device(device)

        # 모델 인스턴스 생성 (학습과 동일한 하이퍼파라미터)
        self.model = MultiChannelTemporalFusionTransformer(
            num_channels=NUM_CHANNELS,
            sequence_length=SEQ_LEN,
            prediction_length=PRED_LEN,
            feature_dim=FEAT_D,
            static_feature_dim=STATIC_D,
            hidden_size=hidden_size,
            num_heads=num_heads,
            num_layers=num_layers,
            dropout=dropout,
        ).to(self.device)

        # 가중치 로드
        self._load_checkpoint()

        # 추론 전용
        self.model.eval()
        torch.set_grad_enabled(False)

    def _load_checkpoint(self) -> None:
        ckpt_file = os.path.join(self.model_path, self.model_name)
        if not os.path.isfile(ckpt_file):
            raise FileNotFoundError(f"모델 체크포인트가 없습니다: {ckpt_file}")

        logger.info(f"Loading model checkpoint from: {ckpt_file}")
        ckpt = torch.load(ckpt_file, map_location=self.device)

        # 일반적인 두 케이스 지원
        if isinstance(ckpt, dict) and "model_state_dict" in ckpt:
            self.model.load_state_dict(ckpt["model_state_dict"])
        elif isinstance(ckpt, dict):
            # plain state_dict로 저장된 경우
            self.model.load_state_dict(ckpt)
        else:
            # TorchScript가 아닌 이상 이 케이스는 드묾
            raise ValueError("알 수 없는 체크포인트 포맷입니다 (state_dict 미탑재).")

        logger.info("모델 가중치 로드 완료")

    # --------- public API ----------

    def predict_house(
        self,
        house_meta_today: Dict,
        # windows_per_device: { device_id: [ [24], [24], ..., (최근 14일) ] }
        windows_per_device: Dict[str, List[List[float]]],
        # appliances_today: [{name, deviceId, energy_efficiency, active_inactive}, ...]
        appliances_today: Optional[List[Dict]] = None,
    ) -> Dict[str, List[float]]:
        """
        가구 1개 단위로 24채널 동시 추론을 수행합니다.
        반환: { device_id: [30길이 예측(Wh)], ... }
        """
        # 1) 채널 배치 결정(기기명 → 채널 인덱스)
        #    device_id -> device_name 매핑 만들기
        devname_by_id = {}
        for ap in (appliances_today or []):
            did = str(ap.get("deviceId"))
            nm  = str(ap.get("name", "기타"))
            if did:
                devname_by_id[did] = nm

        # 2) 텐서 빌드 (1, 24, 14, 59), (1, 51) + 채널→device_id 역매핑
        x_feat, x_static, ch_to_dev = self._build_input_tensors(
            house_meta_today, windows_per_device, devname_by_id
        )

        # 3) 모델 추론
        with torch.no_grad():
            y = self.model(x_feat.to(self.device), x_static.to(self.device))  # (1, 24, 30)
            y = y.squeeze(0).cpu().numpy()  # (24, 30)

        # 4) 채널→device_id 매핑으로 결과 정리
        result: Dict[str, List[float]] = {}
        for ch_idx, device_id in ch_to_dev.items():
            if device_id is None:
                continue
            result[device_id] = y[ch_idx, :].astype(float).tolist()

        return result

    # --------- helpers ----------

    def _build_input_tensors(
        self,
        daily_meta: Dict,
        windows_per_device: Dict[str, List[List[float]]],
        devname_by_id: Dict[str, str],
    ) -> Tuple[torch.Tensor, torch.Tensor, Dict[int, Optional[str]]]:
        """
        - daily_meta: 금일 메타데이터(JSON) (houseType/temperature/... + appliances)
        - windows_per_device: 각 device_id별 14×24 리스트
        - devname_by_id: device_id -> name
        반환:
          features: (1, 24, 14, 59)
          static:   (1, 51)
          ch_to_dev:{ ch_idx(int 0..23) : device_id or None }
        """
        # 채널별(0..23) 14일×59를 담을 버퍼
        features = np.zeros((NUM_CHANNELS, SEQ_LEN, FEAT_D), dtype=np.float32)
        ch_to_dev: Dict[int, Optional[str]] = {i: None for i in range(NUM_CHANNELS)}

        # 1) 먼저 household-level static(51)을 만든다.
        #    static은 모델 내부에서 (B,1,1,H)로 브로드캐스트 되므로 1개만 필요
        #    -> 어떤 채널의 device_name을 쓸지? 학습 코드 특성상 첫 채널의 것을 사용했기 때문에
        #       여기서는 '첫 번째 실제 데이터가 있는 채널'의 이름을 사용.
        first_device_id = next(iter(windows_per_device.keys()), None)
        first_device_name = devname_by_id.get(first_device_id, "기타") if first_device_id else "기타"

        # dummy hourly(24)로 daily_59를 만들 때 쓰지는 않지만, static은 따로 build
        static_51, _ = map_daily_inputs_to_features(
            daily_meta=daily_meta,
            device_id=str(first_device_id) if first_device_id else "",
            hourly_wh=[0.0]*24,
        )

        # 2) 각 device_id를 채널 인덱스로 매핑 → 채널 위치에 14일×59 넣기
        for device_id, days24 in windows_per_device.items():
            # days24: List[List[float]] 길이 14, 각 원소 길이 24
            dev_name = devname_by_id.get(device_id, "기타")
            ch_1based = appliance_slot_from_name(dev_name)  # 1..24
            ch_idx = ch_1based - 1

            if len(days24) != SEQ_LEN:
                raise ValueError(
                    f"device {device_id} window length must be {SEQ_LEN}, got {len(days24)}"
                )

            # 14일 모두에 대해 daily_59 생성 (날씨/가동패턴은 금일 메타 복제)
            for t, hourly in enumerate(days24):
                _, daily_59 = map_daily_inputs_to_features(
                    daily_meta=daily_meta,
                    device_id=str(device_id),
                    hourly_wh=hourly,
                )
                features[ch_idx, t, :] = np.asarray(daily_59, dtype=np.float32)

            ch_to_dev[ch_idx] = device_id

        # (C,L,D) -> (1,C,L,D)
        x_feat = torch.from_numpy(features).unsqueeze(0)        # (1,24,14,59)
        x_stat = torch.from_numpy(np.asarray(static_51, np.float32)).unsqueeze(0)  # (1,51)
        return x_feat, x_stat, ch_to_dev
