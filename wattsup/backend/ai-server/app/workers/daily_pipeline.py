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

logger = logging.getLogger(__name__)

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

    def get_status(self) -> Dict[str, Any]:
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

    async def run_once(self, client: BusinessAPIClient) -> Dict[str, Any]:
        """
        오늘 날짜 기준으로 한 번 실행.
        """
        today = (self._now()).date().isoformat()  # 'YYYY-MM-DD'
        logger.info(f"[DailyPipeline] run_once start for day={today}")

        # 1) 모든 사용자 메타데이터
        users_meta = await client.fetch_all_users_metadata_today()
        logger.info(f"[DailyPipeline] users_meta count={len(users_meta)}")

        saved_total = 0
        pushed_total = 0
        ready_devices = 0

        # 2) 각 가구의 당일 전력 24시각 → 윈도우 push
        for meta in users_meta:
            house_id = str(meta.get("houseId"))
            if not house_id:
                continue

            daily_payloads = await client.fetch_house_daily_power(house_id, today)
            # daily_payloads: [{"device_id": "...", "date":"YYYY-MM-DD", "hourly_wh":[24]}...]

            for p in (daily_payloads or []):
                device_id = str(p.get("device_id"))
                day = str(p.get("date", today))
                hourly = p.get("hourly_wh", [])
                if not device_id or len(hourly) != 24:
                    continue

                info = window_store.push_day(device_id=device_id, day=day, hourly_wh=hourly)
                pushed_total += 1
                if info["ready"]:
                    ready_devices += 1

            # 3) 이 가구의 추론 수행 (윈도우가 준비인 디바이스는 추론에 포함되고, 부족한 채널은 서비스 내부에서 보정)
            docs = await inference_service.run_for_house_async(meta_today=meta)
            saved = await save_many_forecasts(docs)
            saved_total += len(docs)

        return {
            "day": today,
            "houses": len(users_meta),
            "pushed_device_days": pushed_total,
            "ready_devices": ready_devices,
            "saved_docs": saved_total,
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
