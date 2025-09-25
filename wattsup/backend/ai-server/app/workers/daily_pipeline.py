# app/workers/daily_pipeline.py
from __future__ import annotations
import asyncio
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta, date

try:
    from zoneinfo import ZoneInfo  # py>=3.9
except Exception:
    ZoneInfo = None

from app.core.config import settings
# 수정해야됨
from app.adapters.external_api_client import BusinessAPIClient
from app.services.state import window_store, inference_service
from app.databases.database_mongo import save_many_forecasts
from random import gauss, random
import uuid

logger = logging.getLogger(__name__)

########## 더미 테스트
def _yesterday(dt: datetime) -> date:
    return (dt - timedelta(days=1)).date()

def _gen_hourly_profile(dev_name: str, day_idx: int) -> List[float]:
    """
    디바이스별 간단 패턴 생성 (Wh). day_idx로 약간 변동 주기.
    - washer: 이른 아침 한 번 + 저녁 한 번
    - dryer : 오후 피크 위주
    """
    arr = [0.0] * 24
    if "washer" in dev_name.lower():
        peaks = [5, 19]  # 05:00, 19:00
        for h in peaks:
            base = 400 + gauss(0, 30) + day_idx * 1.5
            arr[h] = max(100.0, base)
    elif "dryer" in dev_name.lower():
        peaks = [15, 16]  # 15-16시
        for h in peaks:
            base = 600 + gauss(0, 40) + day_idx * 2.0
            arr[h] = max(120.0, base)
    else:
        # generic: 저녁 완만
        for h in range(18, 22):
            arr[h] = max(80.0, 180 + gauss(0, 20))
    # 잔여 소모 약간
    for h in range(24):
        if arr[h] == 0.0 and random() < 0.15:
            arr[h] = max(10.0, 50 + gauss(0, 8))
    return [float(x) for x in arr]

def _make_dummy_meta(house_id: str, washer_id: str, dryer_id: str) -> Dict[str, Any]:
    return {
        "houseId": house_id,
        "houseType": 1,  # 2~3인 가구
        "temperature": 23.5,
        "windchill": 22.0,
        "humidity": 55.0,
        "appliances": [
            {"name": "washer", "deviceId": washer_id, "power_consumption": 400.0, "energy_efficiency": 0.85,
             "active_inactive": [5, 19]},
            {"name": "dryer",  "deviceId": dryer_id,  "power_consumption": 600.0, "energy_efficiency": 0.80,
             "active_inactive": [15, 16]},
        ],
        "fetched_at": datetime.utcnow().isoformat(),
    }

class DailyPipelineWorker:
    """
    매일 정해진 시간에:
      1) 모든 사용자 메타데이터 수집
      2) 각 가구의 당일 24시각 전력(Wh) 수집
      3) 슬라이딩윈도우에 push
      4) 윈도우 충족 시 24채널(혹은 가용 채널) 추론
      5) MongoDB에 30일 예측 upsert 저장
    를 수행하는 백그라운드 워커.
    """
    @classmethod
    def __init__(self):
        self._task: Optional[asyncio.Task] = None
        self._running = False
        self._last_run: Optional[datetime] = None
        self._last_result: Optional[Dict[str, Any]] = None

        # 스케줄 파라미터
        self.run_hour = settings.ingestion_run_hour or 2   # 기본 새벽 2시
        self.run_min  = settings.ingestion_run_minute or 0
        self.tz_name  = settings.ingestion_tz or "UTC"
        self.tz = ZoneInfo(self.tz_name) if ZoneInfo else None

    @classmethod
    def get_status(cls) -> Dict[str, Any]:
        return {
            "running": self._running,
            "next_run_at": self._calc_next_run_at().isoformat(),
            "last_run": self._last_run.isoformat() if self._last_run else None,
            "last_result": self._last_result,
            "window_devices": window_store.devices(),
        }

    def _now(self) -> datetime:
        if self.tz:
            return datetime.now(self.tz)
        return datetime.utcnow()

    def _calc_next_run_at(self) -> datetime:
        now = self._now()
        target = now.replace(hour=self.run_hour, minute=self.run_min, second=0, microsecond=0)
        if target <= now:
            target = target + timedelta(days=1)
        return target

    async def _sleep_until(self, dt: datetime):
        now = self._now()
        sec = max(0.0, (dt - now).total_seconds())
        await asyncio.sleep(sec)

    async def run_forever(self):
        self._running = True
        client = BusinessAPIClient()

        try:
            while self._running:
                next_run = self._calc_next_run_at()
                logger.info(f"[DailyPipeline] next run @ {next_run.isoformat()} ({self.tz_name})")
                await self._sleep_until(next_run)

                try:
                    self._last_result = await self.run_once(client)
                    self._last_run = self._now()
                    logger.info(f"[DailyPipeline] run finished. summary={self._last_result}")
                except Exception as e:
                    logger.exception(f"[DailyPipeline] run failed: {e}")
                    self._last_result = {"error": str(e)}
                    self._last_run = self._now()

        finally:
            await client.close()
            self._running = False

    async def run_once(
        self,
        client: BusinessAPIClient,
        day: Optional[str] = None,
        force_dummy: Optional[bool] = None,
        force_external_fetch: bool = False,   # ✅ 외부 수집 강제
        house_filter: Optional[str] = None,   # ✅ 특정 집만 추론
    ) -> Dict[str, Any]:

        target_day = day or (self._now()).date().isoformat()
        logger.info(f"[DailyPipeline] run_once start for day={target_day}")

        # 1) ✅ operations(메타데이터) 즉시 조회
        users_meta = await client.fetch_all_users_metadata_today(target_day)
        logger.info(f"[DailyPipeline] users_meta count={len(users_meta)}")

        # 2) ✅ power-deltas 강제 새로고침 옵션
        if force_external_fetch:
            try:
                # 캐시 무시하고 지정한 날짜의 deltas를 다시 가져와 캐시에 채움
                if hasattr(client, "refresh_power_cache"):
                    await client.refresh_power_cache(target_day)
                else:
                    # 호환: 내부 캐시 키 제거 후 ensure 호출
                    client._power_cache.pop(target_day, None)
                    await client._ensure_power_cache(target_day, force=True)  # type: ignore
                logger.info(f"[DailyPipeline] power-deltas refreshed for {target_day}")
            except Exception as e:
                logger.warning(f"[DailyPipeline] refresh_power_cache failed: {e}")

        # 3) ✅ 더미 사용 여부 결정(명시 옵션이 기본설정보다 우선)
        dev_seed = getattr(settings, "dev_seed_on_empty", True)
        use_dummy_seed = force_dummy if force_dummy is not None else dev_seed

        used_dummy = False
        if use_dummy_seed and not users_meta:
            used_dummy = True
            # 더미 식별자
            house_id = "house_dummy_001"
            washer_id = "dev_" + uuid.uuid4().hex[:8]
            dryer_id  = "dev_" + uuid.uuid4().hex[:8]

            dummy_meta = _make_dummy_meta(house_id, washer_id, dryer_id)
            users_meta = [dummy_meta]

            # 어제를 마지막 날로 14일치 윈도우 채움
            end_day = _yesterday(self._now()).isoformat()
            start_dt = (self._now().date() - timedelta(days=14))
            days = [(start_dt + timedelta(days=i)).isoformat() for i in range(1, 15)]

            pushed = 0
            for idx, d in enumerate(days):
                for ap in dummy_meta["appliances"]:
                    hourly = _gen_hourly_profile(ap["name"], idx)
                    window_store.push_day(ap["deviceId"], d, hourly)
                    pushed += 1
            logger.info(f"[DailyPipeline][DEV] seeded {pushed} device-days for dummy house")

        saved_total = 0
        pushed_total = 0
        ready_devices = 0

        # 4) ✅ 공통 루프 (더미/실수집 공통)
        for meta in users_meta:
            hid = str(meta.get("houseId") or "")
            if not hid:
                continue
            # 특정 집만 실행하고 싶을 때 필터
            if house_filter and hid != str(house_filter):
                continue

            if used_dummy:
                # 시드 모드면 당일 데이터 한 번 더 푸시(옵션)
                for ap in meta.get("appliances", []):
                    hourly = _gen_hourly_profile(ap["name"], 15)
                    info = window_store.push_day(device_id=str(ap["deviceId"]), day=target_day, hourly_wh=hourly)
                    pushed_total += 1
                    if info["ready"]:
                        ready_devices += 1
            else:
                # 실수집: 강제 새로고침된 캐시에서 per-house 꺼내서 push
                daily_payloads = await client.fetch_house_daily_power(hid, target_day)
                for p in (daily_payloads or []):
                    device_id = str(p.get("device_id") or "")
                    day_str   = str(p.get("date", target_day))
                    hourly    = p.get("hourly_wh", [])
                    if not device_id or len(hourly) != 24:
                        continue
                    info = window_store.push_day(device_id=device_id, day=day_str, hourly_wh=hourly)
                    pushed_total += 1
                    if info["ready"]:
                        ready_devices += 1

            # 추론 및 저장
            docs = await inference_service.run_for_house_async(meta_today=meta)
            logger.debug(f"[DailyPipeline] docs={docs}")
            saved = await save_many_forecasts(docs)
            saved_total += len(docs)

        return {
            "day": target_day,
            "houses": (len(users_meta) if not house_filter else 1),
            "pushed_device_days": pushed_total,
            "ready_devices": ready_devices,
            "saved_docs": saved_total,
            "dev_seed_used": used_dummy,
            "forced_external_fetch": force_external_fetch,
            "house_filter": house_filter,
        }


    async def start(self):
        if self._task and not self._task.done():
            return
        self._task = asyncio.create_task(self.run_forever())
        logger.info("[DailyPipeline] started")

    async def stop(self):
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("[DailyPipeline] stopped")

# 전역 워커 인스턴스
daily_pipeline = DailyPipelineWorker()
