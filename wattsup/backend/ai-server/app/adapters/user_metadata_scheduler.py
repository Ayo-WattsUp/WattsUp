# app/adapters/user_metadata_scheduler.py
"""
사용자 메타데이터(가동여부) + 스마트싱스(전력변화량) 스케줄러
→ 매일 새벽 1시에 '어제 날짜'로 두 엔드포인트를 일괄 호출
"""
import asyncio
import logging
from datetime import datetime, time, timedelta
from typing import Dict, Any, List

from app.core.config import settings
from app.adapters.external_api_client import BusinessAPIClient
import app.adapters.user_metadata_cache as user_metadata_cache

logger = logging.getLogger(__name__)

class UserMetadataScheduler:
    def __init__(self, update_interval_hours: int = 24):
        self.update_interval_hours = update_interval_hours
        self.is_running = False
        self.task = None
        self.client = BusinessAPIClient()

    async def start(self):
        if self.is_running:
            logger.warning("스케줄러가 이미 실행 중입니다")
            return
        self.is_running = True
        self.task = asyncio.create_task(self._scheduler_loop())
        logger.info("스케줄러 시작 (매일 01:00, 어제 날짜 수집)")

    async def stop(self):
        if not self.is_running:
            logger.warning("스케줄러가 실행 중이 아닙니다")
            return
        self.is_running = False
        if self.task:
            self.task.cancel()
            try:
                await self.task
            except asyncio.CancelledError:
                pass
        logger.info("스케줄러 중지")

    async def _scheduler_loop(self):
        while self.is_running:
            try:
                next_run = self._next_1am()
                wait_seconds = max(0.0, (next_run - datetime.now()).total_seconds())
                logger.info(f"다음 01:00까지 {wait_seconds/3600:.2f}시간 대기")
                await asyncio.sleep(wait_seconds)

                if self.is_running:
                    await self._run_daily()

            except asyncio.CancelledError:
                logger.info("스케줄러 루프 취소됨")
                break
            except Exception as e:
                logger.error(f"스케줄러 루프 오류: {e}")
                await asyncio.sleep(3600)

    def _next_1am(self) -> datetime:
        now = datetime.now()
        today_1am = datetime.combine(now.date(), time(1, 0, 0))
        return today_1am if now < today_1am else today_1am + timedelta(days=1)

    async def _run_daily(self):
        """
        01:00에 실행:
          - day = 어제 날짜 (완결된 하루)
          - /smart/daily/operations/{day}  → 메타(가동여부) 일괄 캐시
          - /smart/daily/power-deltas/{day} → 24h 전력 일괄 캐시/적재
        """
        day = (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")
        logger.info(f"[01:00] 일괄 업데이트 시작 (day={day})")

        # 1) 가동여부(메타) 조회
        try:
            ops = await self.client.fetch_all_users_operations(day)
            ok = 0
            for md in ops or []:
                try:
                    # 캐시 모듈 API에 맞게 저장
                    # set_user_metadata(house_id, data) 형태라고 가정
                    if user_metadata_cache.set_user_metadata(md["houseId"], md):
                        ok += 1
                except Exception as e:
                    logger.error(f"houseId={md.get('houseId')} 메타 저장 실패: {e}")
            logger.info(f"가동여부(메타) 업데이트: {ok}/{len(ops or [])}")
        except Exception as e:
            logger.error(f"operations 수집 실패: {e}")

        # 2) 전력변화량(24h) 조회
        try:
            daily = await self.client.fetch_all_houses_daily_power(day)
            logger.info(f"전력변화량 수집: {len(daily)} 항목")

            # 프로젝트 정책에 맞게 적재/가공
            # 예) 캐시에 벌크 저장 API가 있다면 사용
            if hasattr(user_metadata_cache, "cache_daily_power_bulk"):
                try:
                    user_metadata_cache.cache_daily_power_bulk(daily, ttl_seconds=1800)
                    logger.info("전력변화량 캐시에 저장 완료(TTL=1800s)")
                except Exception as e:
                    logger.warning(f"전력변화량 캐시 저장 스킵/오류: {e}")
        except Exception as e:
            logger.error(f"power-deltas 수집 실패: {e}")

        logger.info("[01:00] 일괄 업데이트 끝")

    async def force_update_now(self):
        logger.info("강제 일괄 업데이트 실행")
        await self._run_daily()

    def get_scheduler_status(self) -> Dict[str, Any]:
        return {
            "is_running": self.is_running,
            "update_interval_hours": self.update_interval_hours,
            "next_update_time": self._next_1am().isoformat() if self.is_running else None,
        }


# 전역 인스턴스
user_metadata_scheduler = UserMetadataScheduler()
