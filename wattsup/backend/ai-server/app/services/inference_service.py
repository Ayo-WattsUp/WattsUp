# app/services/inference_service.py
from __future__ import annotations
import os
import logging
from typing import Dict, List, Tuple, Optional
from datetime import datetime, timedelta, date

import torch, pickle
import numpy as np

from app.core.config import settings
from models.multi_channel_tft_model import MultiChannelTemporalFusionTransformer
from app.adapters.feature_mapper import (
    map_daily_inputs_to_features,
    appliance_slot_from_name,
)

logger = logging.getLogger(__name__)

NUM_CHANNELS = 24
SEQ_LEN      = 14
FEAT_D       = 59
STATIC_D     = 51

class InferenceService:
    def __init__(
        self,
        window_store=None,
        model_path: Optional[str] = None,
        model_name: Optional[str] = None,
        device: str = "cpu",
        hidden_size: int = 64,
        num_heads: int = 4,
        num_layers: int = 2,
        dropout: float = 0.1,
    ) -> None:
        self.window_store = window_store
        self.model_path = model_path or settings.model_path
        self.model_name = model_name or settings.model_name
        self.device = torch.device(device)

        # --- 체크포인트에서 내부 헤드 길이(=학습 pred_len) 추론 ---
        self.pred_len = 30  # fallback
        self._ckpt = None
        ckpt_file = os.path.join(self.model_path, self.model_name)
        if not os.path.isfile(ckpt_file):
            raise FileNotFoundError(f"모델 체크포인트가 없습니다: {ckpt_file}")
        self._ckpt = torch.load(ckpt_file, map_location="cpu")
        state = self._ckpt.get("model_state_dict", self._ckpt)
        inferred = None
        for k, v in state.items():
            if k.startswith("output_layers.0") and k.endswith("3.weight") and v.ndim == 2:
                inferred = int(v.shape[0])  # out_features = pred_len
                break
        if inferred:
            self.pred_len = inferred
            logger.info(f"[InferenceService] checkpoint pred_len={self.pred_len}")
        else:
            logger.warning("[InferenceService] pred_len inference failed; using default 30")

        # --- 모델 생성(체크포인트의 pred_len으로) & 가중치 로드 ---
        self.model = MultiChannelTemporalFusionTransformer(
            num_channels=NUM_CHANNELS,
            sequence_length=SEQ_LEN,
            prediction_length=self.pred_len,  # <-- 7처럼 체크포인트와 일치
            feature_dim=FEAT_D,
            static_feature_dim=STATIC_D,
            hidden_size=hidden_size,
            num_heads=num_heads,
            num_layers=num_layers,
            dropout=dropout,
        ).to(self.device)

        self.model.load_state_dict(state)  # strict=True
        self.model.eval()
        torch.set_grad_enabled(False)

        # 최종 목표 지평 (환경변수 없으면 30일)
        self.target_horizon = getattr(settings, "prediction_horizon_days", 30)

        # 스케일러 로드
        scalers_path = os.path.join(self.model_path, "scalers.pkl")  # 저장한 경로에 맞춰 조정
        self.feature_scaler = None
        self.target_scaler = None
        self.channel_scalers = None
        if os.path.isfile(scalers_path):
            with open(scalers_path, "rb") as f:
                s = pickle.load(f)
            self.feature_scaler = s.get("feature_scaler", None)
            self.target_scaler  = s.get("target_scaler", None)
            self.channel_scalers = s.get("channel_scalers", None)
            logger.info("[InferenceService] scalers loaded")
        else:
            logger.warning("[InferenceService] scalers.pkl not found -> run w/o scaling (권장X)")

    # ---------- 스케일/역스케일 유틸 ----------
    def _scale_features(self, x_feat: np.ndarray) -> np.ndarray:
        """
        x_feat: (1, 24, 14, 59) numpy
        반환: 동일 shape, feature_scaler로 표준화된 값
        """
        if self.feature_scaler is None:
            return x_feat
        B, C, T, F = x_feat.shape
        flat = x_feat.reshape(-1, F)                 # (B*C*T, 59)
        flat = self.feature_scaler.transform(flat)   # 표준화
        return flat.reshape(B, C, T, F)

    def _inverse_targets(self, y: np.ndarray) -> np.ndarray:
        """
        y: (24, pred_len) 또는 (pred_len, 24) -> 내부에서 (24, pred_len)으로 맞춰 처리
        반환: 원본 단위로 역정규화된 (24, pred_len)
        """
        # 축 정렬
        if y.ndim != 2:
            raise ValueError(f"y must be 2D, got {y.shape}")
        if y.shape[0] != NUM_CHANNELS and y.shape[1] == NUM_CHANNELS:
            y = y.T  # -> (24, pred_len)

        if self.channel_scalers:  # 채널별 스케일러가 있는 경우
            out = np.zeros_like(y, dtype=np.float32)
            for ch in range(NUM_CHANNELS):
                sc = self.channel_scalers.get(ch, None)
                if sc is None:
                    out[ch, :] = y[ch, :]
                else:
                    out[ch, :] = sc.inverse_transform(y[ch, :].reshape(-1, 1)).ravel()
            return out

        # 채널별 스케일러가 없으면 공통 target_scaler(열=pred_len)를 사용
        if self.target_scaler is None:
            return y  # 스케일러가 없으면 그대로 반환
        out = np.zeros_like(y, dtype=np.float32)
        for ch in range(NUM_CHANNELS):
            out[ch, :] = self.target_scaler.inverse_transform(y[ch, :].reshape(1, -1)).ravel()
        return out
    # ----------------- 공개 API -----------------
    SEQ_LEN = 14
    async def run_for_house_async(self, meta_today: Dict) -> List[Dict]:
        if self.window_store is None:
            logger.warning("window_store가 없습니다. 예측을 수행하지 않습니다.")
            return []

        house_id = str(meta_today.get("houseId", ""))
        appliances = meta_today.get("appliances", []) or []

        windows_per_device: Dict[str, List[List[float]]] = {}
        last_day_per_device: Dict[str, date] = {}

        # 준비된 디바이스만 수집
        for ap in appliances:
            dev_id = str(ap.get("deviceId") or "")
            if not dev_id:
                continue
            if not self.window_store.is_ready(dev_id):
                continue
            wnd = self.window_store.get_window(dev_id)
            if not wnd or len(wnd) != SEQ_LEN:
                continue

            windows_per_device[dev_id] = [s.hourly_wh for s in wnd]
            y, m, d = map(int, wnd[-1].day.split("-"))
            last_day_per_device[dev_id] = date(y, m, d)

        if not windows_per_device:
            logger.info(f"[Inference] house={house_id} ready device 없음. skip")
            return []

        # ---- 30일 확장 예측 실행 ----
        pred_30 = self.predict_house_extended(
            house_meta_today=meta_today,
            windows_per_device=windows_per_device,
            appliances_today=appliances,
            target_horizon=self.target_horizon,   # 보통 30
        )

        now_utc = datetime.utcnow()
        now_iso = now_utc.isoformat() + "Z"
        run_date = now_utc.date().isoformat()

        model_meta = {
            "name": "MultiChannelTFT",
            "version": (self.model_name or "v1"),
            "prediction_length": self.target_horizon,
            "internal_chunk": self.pred_len,  # ex) 7
        }

        devices_docs: List[Dict] = []
        for ap in appliances:
            dev_id = str(ap.get("deviceId") or "")
            if dev_id not in pred_30:
                continue

            dev_name = ap.get("name") or "etc"
            last_day = last_day_per_device.get(dev_id, now_utc.date())
            start_dt = last_day + timedelta(days=1)
            end_dt = start_dt + timedelta(days=self.target_horizon - 1)

            yhat = pred_30[dev_id]
            days_map: Dict[str, float] = {}
            cur = start_dt
            for v in yhat:
                days_map[cur.isoformat()] = float(v)
                cur += timedelta(days=1)

            devices_docs.append({
                "device_id": dev_id,
                "name": dev_name,
                "last_observed_day": last_day.isoformat(),
                "start_date": start_dt.isoformat(),
                "end_date": end_dt.isoformat(),
                "days": days_map,
            })

        if not devices_docs:
            logger.info(f"[Inference] house={house_id} 예측 결과 없음. skip")
            return []

        # 가구 단위 단일 문서
        house_doc = {
            "userId": house_id,
            "generated_at": now_iso,
            "run_date": run_date,
            "model": model_meta,
            "horizon_days": self.target_horizon,
            "device_count": len(devices_docs),
            "devices": devices_docs,
        }

        # 반환은 리스트 인터페이스 유지 (상위 저장 로직과 호환)
        return [house_doc]

    # ----------------- 30일 확장 핵심 -----------------

    def predict_house_extended(
        self,
        house_meta_today: Dict,
        windows_per_device: Dict[str, List[List[float]]],
        appliances_today: Optional[List[Dict]] = None,
        target_horizon: int = 30,
    ) -> Dict[str, List[float]]:
        """
        내부 헤드 길이(self.pred_len, 예: 7)로 여러 번 롤링 실행하여 target_horizon(예: 30)까지 확장.
        반환: { device_id: [target_horizon 길이 예측] }
        """
        # 사본을 만들어서 안전하게 수정
        cur_windows = {k: [list(x) for x in v] for k, v in windows_per_device.items()}
        results: Dict[str, List[float]] = {k: [] for k in windows_per_device.keys()}

        # 디바이스 이름 매핑
        devname_by_id = {}
        for ap in (appliances_today or []):
            did = str(ap.get("deviceId") or "")
            nm  = str(ap.get("name", "etc"))
            if did:
                devname_by_id[did] = nm

        # 장치별 시간대별 비율 패턴(24길이)을 미리 계산
        base_patterns = {
            dev_id: self._avg_hourly_pattern(cur_windows[dev_id]) for dev_id in cur_windows.keys()
        }

        remaining = int(target_horizon)
        while remaining > 0:
            # 1) 현재 창으로 한 번 추론 (길이 = self.pred_len)
            chunk_pred = self._predict_once(house_meta_today, cur_windows, devname_by_id)  # {dev_id: [pred_len]}

            # 2) 이번에 실제로 사용할 스텝 수
            take = min(self.pred_len, remaining)

            # 3) 결과 누적 + 창을 앞으로 미는 작업
            for dev_id, seq in chunk_pred.items():
                # 3-1) 결과 누적
                results[dev_id].extend(seq[:take])

                # 3-2) 창 업데이트: 예측한 하루 총합을 시간대별로 분배하여 24시각 배열로 만든 뒤 append
                pattern = base_patterns.get(dev_id, np.ones(24, dtype=np.float32) / 24.0)
                for i in range(take):
                    total = float(seq[i])
                    hourly = self._synthesize_hourly_from_total(total, pattern)  # 길이 24
                    # 창 갱신
                    cur_windows[dev_id].append(hourly)
                    if len(cur_windows[dev_id]) > SEQ_LEN:
                        cur_windows[dev_id].pop(0)

                # (옵션) 패턴을 예측일 포함하여 서서히 업데이트하고 싶다면 여기서 pattern 재계산
                # base_patterns[dev_id] = self._avg_hourly_pattern(cur_windows[dev_id])

            remaining -= take

        return results

    # 한 번 추론(현재 창 그대로)
    def _predict_once(
        self,
        house_meta_today: Dict,
        windows_per_device: Dict[str, List[List[float]]],
        devname_by_id: Dict[str, str],
    ) -> Dict[str, List[float]]:
        x_feat, x_static, ch_to_dev = self._build_input_tensors(
            daily_meta=house_meta_today,
            windows_per_device=windows_per_device,
            devname_by_id=devname_by_id
        )

        # (중요) 입력 정규화: numpy로 변환 → 표준화 → torch로 환원
        xf_np = x_feat.numpy()                    # (1,24,14,59)
        xf_np = self._scale_features(xf_np)       # feature_scaler 적용
        x_feat = torch.from_numpy(xf_np).to(self.device)
        x_static = x_static.to(self.device)       # static은 학습에서도 정규화 안했음

        with torch.no_grad():
            y = self.model(x_feat, x_static)      # 모델 출력 shape 주의
            y = y.squeeze(0).cpu().numpy()        # 예: (24, pred_len) 또는 (pred_len, 24)

        # (중요) 출력 역정규화
        y_real = self._inverse_targets(y)         # -> (24, pred_len), 원본 단위
        # 음수 클리핑!!!!!!
        y_real = np.maximum(y_real, 0.0)

        out: Dict[str, List[float]] = {}
        for ch_idx, device_id in ch_to_dev.items():
            if device_id is None:
                continue
            out[device_id] = y_real[ch_idx, :].astype(float).tolist()
        return out

    # 창→입력 텐서 구성 (기존과 동일)
    def _build_input_tensors(
        self,
        daily_meta: Dict,
        windows_per_device: Dict[str, List[List[float]]],
        devname_by_id: Dict[str, str],
    ) -> Tuple[torch.Tensor, torch.Tensor, Dict[int, Optional[str]]]:
        features = np.zeros((NUM_CHANNELS, SEQ_LEN, FEAT_D), dtype=np.float32)
        ch_to_dev: Dict[int, Optional[str]] = {i: None for i in range(NUM_CHANNELS)}

        first_device_id = next(iter(windows_per_device.keys()), None)
        if first_device_id:
            static_51, _ = map_daily_inputs_to_features(
                daily_meta=daily_meta,
                device_id=str(first_device_id),
                hourly_wh=[0.0] * 24,
            )
        else:
            static_51 = [0.0] * STATIC_D

        for device_id, days24 in windows_per_device.items():
            dev_name = devname_by_id.get(device_id, "etc")
            ch_1based = appliance_slot_from_name(dev_name)  # 1..24
            ch_idx = ch_1based - 1

            if len(days24) != SEQ_LEN:
                raise ValueError(f"device {device_id} window length must be {SEQ_LEN}, got {len(days24)}")

            for t, hourly in enumerate(days24):
                _, daily_59 = map_daily_inputs_to_features(
                    daily_meta=daily_meta,
                    device_id=str(device_id),
                    hourly_wh=hourly,
                )
                features[ch_idx, t, :] = np.asarray(daily_59, dtype=np.float32)

            ch_to_dev[ch_idx] = device_id

        x_feat = torch.from_numpy(features).unsqueeze(0)  # (1,24,14,59)
        x_stat = torch.from_numpy(np.asarray(static_51, np.float32)).unsqueeze(0)  # (1,51)
        return x_feat, x_stat, ch_to_dev

    # ---- 시간대별 패턴 계산 & 합계 분배 유틸 ----
    @staticmethod
    def _avg_hourly_pattern(days24: List[List[float]]) -> np.ndarray:
        """최근 창에서 (각 시각 Wh / 일합계)의 평균을 구해 24길이 분포로 반환."""
        eps = 1e-6
        fracs = []
        for arr in days24:
            s = float(np.nansum(arr))
            if s <= eps:
                continue
            fracs.append(np.asarray(arr, dtype=np.float32) / s)
        if not fracs:
            return np.ones(24, dtype=np.float32) / 24.0
        pat = np.mean(np.stack(fracs, axis=0), axis=0)
        pat = np.clip(pat, 0.0, None)
        if pat.sum() <= eps:
            return np.ones(24, dtype=np.float32) / 24.0
        return (pat / pat.sum()).astype(np.float32)

    @staticmethod
    def _synthesize_hourly_from_total(total: float, pattern: np.ndarray) -> List[float]:
        """일합계(total)를 시간대 비율(pattern)로 분배하여 길이 24 시계열을 생성."""
        total = max(float(total), 0.0)
        hourly = (pattern * total).astype(np.float32)
        # 합이 미세하게 어긋나면 마지막에 보정
        diff = float(total - hourly.sum())
        if abs(diff) > 1e-4:
            hourly[-1] = float(hourly[-1] + diff)
        return hourly.tolist()
