"""
사용자 메타데이터 스케줄러
매일 0시에 사용자 메타데이터 업데이트
"""
import asyncio
import logging
from datetime import datetime, time
from typing import List, Dict, Any
import aiohttp
import app.adapters.user_metadata_cache as user_metadata_cache
import app.adapters.external_api_client as external_api_client
from app.core.config import settings

logger = logging.getLogger(__name__)

class UserMetadataScheduler:
    """사용자 메타데이터 스케줄러 클래스"""
    
    def __init__(self, update_interval_hours: int = 24):
        """스케줄러 초기화"""
        self.update_interval_hours = update_interval_hours
        self.is_running = False
        self.task = None
        self.api_endpoints = {
            "user_metadata": f"{settings.business_server_url}/user-metadata/",
        }
    
    async def start(self):
        """스케줄러 시작"""
        if self.is_running:
            logger.warning("스케줄러가 이미 실행 중입니다")
            return
        
        self.is_running = True
        self.task = asyncio.create_task(self._scheduler_loop())
        logger.info("사용자 메타데이터 스케줄러 시작")
    
    async def stop(self):
        """스케줄러 중지"""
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
        logger.info("사용자 메타데이터 스케줄러 중지")
    
    async def _scheduler_loop(self):
        """스케줄러 메인 루프"""
        while self.is_running:
            try:
                current_time = datetime.now().time()
                target_time = time(0, 0)  # 0시 0분
                
                # 다음 0시까지 대기
                next_update = self._get_next_update_time()
                wait_seconds = (next_update - datetime.now()).total_seconds()
                
                logger.info(f"다음 업데이트까지 {wait_seconds/3600:.1f}시간 대기")
                await asyncio.sleep(wait_seconds)
                
                if self.is_running:
                    await self._update_all_user_metadata()
                    
            except asyncio.CancelledError:
                logger.info("스케줄러 루프 취소됨")
                break
            except Exception as e:
                logger.error(f"스케줄러 루프 오류: {str(e)}")
                await asyncio.sleep(3600)  # 1시간 후 재시도
    
    def _get_next_update_time(self) -> datetime:
        """다음 업데이트 시간 계산"""
        now = datetime.now()
        today_midnight = datetime.combine(now.date(), time(0, 0))
        
        if now < today_midnight:
            # 오늘 0시가 아직 안 지났으면 오늘 0시
            return today_midnight
        else:
            # 오늘 0시가 지났으면 내일 0시
            return today_midnight.replace(day=today_midnight.day + 1)
    
    async def _update_all_user_metadata(self):
        """모든 사용자 메타데이터 업데이트 (비즈니스 서버에서 한 번에)"""
        try:
            logger.info("비즈니스 서버에서 모든 사용자 메타데이터 일괄 업데이트 시작")
            
            # 비즈니스 서버에서 모든 사용자 메타데이터와 날씨 데이터를 한 번에 조회
            all_metadata = await external_api_client.get_all_users_with_weather()
            
            if not all_metadata:
                logger.info("비즈니스 서버에서 업데이트할 사용자가 없습니다")
                return
            
            # 각 사용자 메타데이터를 캐시에 저장
            updated_count = 0
            for metadata in all_metadata:
                try:
                    # 캐시에 저장 (날씨 데이터는 이미 포함되어 있음)
                    if user_metadata_cache.set_user_metadata(metadata.houseId, metadata):
                        updated_count += 1
                        logger.info(f"사용자 {metadata.houseId} 메타데이터 업데이트 성공")
                    else:
                        logger.error(f"사용자 {metadata.houseId} 메타데이터 캐시 저장 실패")
                        
                except Exception as e:
                    logger.error(f"사용자 {metadata.houseId} 메타데이터 업데이트 실패: {str(e)}")
            
            logger.info(f"사용자 메타데이터 일괄 업데이트 완료: {updated_count}/{len(all_metadata)}")
            
        except Exception as e:
            logger.error(f"사용자 메타데이터 일괄 업데이트 오류: {str(e)}")
    
    
    async def force_update_now(self):
        """즉시 모든 사용자 메타데이터 업데이트"""
        logger.info("강제 사용자 메타데이터 업데이트 시작")
        await self._update_all_user_metadata()
    
    def get_scheduler_status(self) -> Dict[str, Any]:
        """스케줄러 상태 조회"""
        return {
            "is_running": self.is_running,
            "update_interval_hours": self.update_interval_hours,
            "next_update_time": self._get_next_update_time().isoformat() if self.is_running else None
        }

# 전역 스케줄러 인스턴스
user_metadata_scheduler = UserMetadataScheduler()
