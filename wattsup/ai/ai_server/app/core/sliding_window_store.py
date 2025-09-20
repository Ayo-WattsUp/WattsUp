from __future__ import annotations
from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
from collections import defaultdict
import numpy as np
from datetime import date, datetime
import asyncio
from collections import defaultdict

WINDOW_DAYS_DEFAULT = 14


class SlidingWindowStore:
    def __init__(self, window_days: int = WINDOW_DAYS_DEFAULT):
        self.window_days = int(window_days)
        self._store: Dict[str, DeviceWindow] = {}
        self._locks: Dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)

    async def push_day_async(self, device_id: str, day: str, hourly_wh: List[float]) -> Dict[str, object]:
        async with self._locks[device_id]:
            return self.push_day(device_id, day, hourly_wh)


@dataclass
class DailyPowerSample:
    device_id: str
    day: str                    # 'YYYY-MM-DD'
    hourly_wh: List[float]      # 길이 24
    total_wh: float             # sum(hourly_wh)

    @staticmethod
    def from_hourly(device_id: str, day: str, hourly_wh: List[float]) -> "DailyPowerSample":
        if len(hourly_wh) != 24:
            raise ValueError(f"hourly_wh must be length 24, got {len(hourly_wh)}")
        total = float(np.nansum(np.asarray(hourly_wh, dtype=float)))
        # 형식 보정
        _ = datetime.strptime(day, "%Y-%m-%d")  # 형식 검증
        return DailyPowerSample(
            device_id=device_id,
            day=day,
            hourly_wh=[float(x) for x in hourly_wh],
            total_wh=total
        )

class DeviceWindow:
    """
    디바이스 1개에 대한 최근 N일(기본 14일) 슬라이딩 윈도우 버퍼.
    - 동일 날짜로 다시 들어오면 해당 날짜 데이터는 갱신(교체).
    - 정렬 기준은 day(YYYY-MM-DD)로 오름차순 정렬 후, 마지막 N일만 유지.
    """
    def __init__(self, device_id: str, window_days: int = WINDOW_DAYS_DEFAULT):
        self.device_id = device_id
        self.window_days = int(window_days)
        self._samples: Dict[str, DailyPowerSample] = {}  # key = day

    def push(self, sample: DailyPowerSample) -> None:
        if sample.device_id != self.device_id:
            raise ValueError(f"DeviceWindow({self.device_id}) got sample for {sample.device_id}")
        # 동일 날짜는 교체
        self._samples[sample.day] = sample
        # 최근 window_days개만 남기도록 정렬/트림
        days_sorted = sorted(self._samples.keys())  # 'YYYY-MM-DD' 문자열 비교로 자연 오름차순
        if len(days_sorted) > self.window_days:
            # 오래된 것 삭제
            for d in days_sorted[:-self.window_days]:
                self._samples.pop(d, None)

    def size(self) -> int:
        return len(self._samples)

    def is_ready(self) -> bool:
        return self.size() >= self.window_days

    def get_days(self) -> List[str]:
        return sorted(self._samples.keys())

    def get_window(self) -> List[DailyPowerSample]:
        """
        정렬된 최근 window_days 샘플 리스트 반환.
        준비가 안됐으면 빈 리스트 반환.
        """
        if not self.is_ready():
            return []
        return [self._samples[d] for d in self.get_days()[-self.window_days:]]

    def get_arrays(self) -> Tuple[np.ndarray, np.ndarray]:
        """
        (hourly_matrix, totals) 반환
        - hourly_matrix: shape = (window_days, 24)
        - totals: shape = (window_days,)
        준비가 안됐으면 (빈 배열, 빈 배열) 반환.
        """
        wnd = self.get_window()
        if not wnd:
            return np.empty((0, 24), dtype=float), np.empty((0,), dtype=float)

        hourly_mat = np.asarray([s.hourly_wh for s in wnd], dtype=float)  # (N, 24)
        totals = np.asarray([s.total_wh for s in wnd], dtype=float)       # (N,)
        return hourly_mat, totals


class SlidingWindowStore:
    """
    여러 디바이스에 대한 슬라이딩 윈도우를 관리.
    - push_day(...) 로 하루치 데이터 입력
    - 장치별 최근 14일 윈도우가 준비되면 is_ready=True
    """
    def __init__(self, window_days: int = WINDOW_DAYS_DEFAULT):
        self.window_days = int(window_days)
        self._store: Dict[str, DeviceWindow] = {}

    def _get_or_create(self, device_id: str) -> DeviceWindow:
        if device_id not in self._store:
            self._store[device_id] = DeviceWindow(device_id, self.window_days)
        return self._store[device_id]

    def push_day(self, device_id: str, day: str, hourly_wh: List[float]) -> Dict[str, object]:
        """
        하루치(24개) 시계열을 윈도우에 추가. 동일 날짜면 갱신.
        Returns:
            {
              "device_id": str,
              "day": str,
              "ready": bool,                 # 윈도우가 14일 채워졌는지
              "window_days": int,            # 현재 버퍼에 쌓인 일수
              "latest_days": List[str]       # 버퍼 보유 날짜(최근순 아님)
            }
        """
        win = self._get_or_create(device_id)
        sample = DailyPowerSample.from_hourly(device_id, day, hourly_wh)
        win.push(sample)
        return {
            "device_id": device_id,
            "day": day,
            "ready": win.is_ready(),
            "window_days": win.size(),
            "latest_days": win.get_days(),
        }

    def get_window(self, device_id: str) -> List[DailyPowerSample]:
        return self._get_or_create(device_id).get_window()

    def get_arrays(self, device_id: str) -> Tuple[np.ndarray, np.ndarray]:
        return self._get_or_create(device_id).get_arrays()

    def window_size(self, device_id: str) -> int:
        return self._get_or_create(device_id).size()

    def is_ready(self, device_id: str) -> bool:
        return self._get_or_create(device_id).is_ready()

    def devices(self) -> List[str]:
        return list(self._store.keys())
