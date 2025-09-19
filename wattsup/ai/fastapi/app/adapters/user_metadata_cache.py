"""
사용자 메타데이터 캐싱 시스템
하루 동안 캐싱하고 매일 0시에 업데이트
"""
import json
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
import redis
from models import UserMetadata, UserMetadataRequest
from config import settings

logger = logging.getLogger(__name__)

class UserMetadataCache:
    """사용자 메타데이터 캐싱 클래스"""
    
    def __init__(self, redis_url: str = None):
        """캐시 초기화"""
        redis_url = redis_url or settings.redis_url
        try:
            self.redis_client = redis.from_url(redis_url, decode_responses=True)
            self.redis_client.ping()  # 연결 테스트
            logger.info("Redis 연결 성공")
        except Exception as e:
            logger.warning(f"Redis 연결 실패, 메모리 캐시 사용: {str(e)}")
            self.redis_client = None
            self.memory_cache: Dict[str, Dict[str, Any]] = {}
    
    def _get_cache_key(self, house_id: str) -> str:
        """캐시 키 생성"""
        return f"user_metadata:{house_id}"
    
    def _get_today_key(self) -> str:
        """오늘 날짜 키 생성"""
        return datetime.now().strftime("%Y-%m-%d")
    
    def _is_cache_valid(self, cached_data: Dict[str, Any]) -> bool:
        """캐시 유효성 검사 (오늘 데이터인지 확인)"""
        if not cached_data:
            return False
        
        cached_date = cached_data.get("cached_date")
        if not cached_date:
            return False
        
        try:
            cached_date_obj = datetime.fromisoformat(cached_date)
            today = datetime.now().date()
            return cached_date_obj.date() == today
        except Exception:
            return False
    
    def get_user_metadata(self, house_id: str) -> Optional[UserMetadata]:
        """사용자 메타데이터 조회 (캐시에서)"""
        try:
            cache_key = self._get_cache_key(house_id)
            
            if self.redis_client:
                # Redis에서 조회
                cached_data = self.redis_client.get(cache_key)
                if cached_data:
                    cached_data = json.loads(cached_data)
                    if self._is_cache_valid(cached_data):
                        logger.info(f"Redis에서 사용자 메타데이터 조회: {house_id}")
                        return UserMetadata(**cached_data["data"])
            else:
                # 메모리 캐시에서 조회
                if house_id in self.memory_cache:
                    cached_data = self.memory_cache[house_id]
                    if self._is_cache_valid(cached_data):
                        logger.info(f"메모리에서 사용자 메타데이터 조회: {house_id}")
                        return UserMetadata(**cached_data["data"])
            
            logger.info(f"캐시에서 사용자 메타데이터를 찾을 수 없음: {house_id}")
            return None
            
        except Exception as e:
            logger.error(f"사용자 메타데이터 조회 오류: {str(e)}")
            return None
    
    def set_user_metadata(self, house_id: str, metadata: UserMetadata) -> bool:
        """사용자 메타데이터 저장 (캐시에)"""
        try:
            cache_key = self._get_cache_key(house_id)
            today = self._get_today_key()
            
            cache_data = {
                "data": metadata.dict(),
                "cached_date": datetime.now().isoformat(),
                "expires_at": (datetime.now() + timedelta(days=1)).isoformat()
            }
            
            if self.redis_client:
                # Redis에 저장 (24시간 TTL)
                self.redis_client.setex(
                    cache_key, 
                    timedelta(days=1), 
                    json.dumps(cache_data, default=str)
                )
                logger.info(f"Redis에 사용자 메타데이터 저장: {house_id}")
            else:
                # 메모리 캐시에 저장
                self.memory_cache[house_id] = cache_data
                logger.info(f"메모리에 사용자 메타데이터 저장: {house_id}")
            
            return True
            
        except Exception as e:
            logger.error(f"사용자 메타데이터 저장 오류: {str(e)}")
            return False
    
    def update_user_metadata(self, house_id: str, request: UserMetadataRequest) -> Optional[UserMetadata]:
        """사용자 메타데이터 업데이트"""
        try:
            # 새로운 메타데이터 생성
            metadata = UserMetadata(
                houseId=request.houseId,
                houseType=request.houseType,
                appliances=request.appliances,
                temperature=request.temperature,
                windchill=request.windchill,
                humidity=request.humidity,
                updated_at=datetime.now()
            )
            
            # 캐시에 저장
            if self.set_user_metadata(house_id, metadata):
                logger.info(f"사용자 메타데이터 업데이트 완료: {house_id}")
                return metadata
            else:
                logger.error(f"사용자 메타데이터 업데이트 실패: {house_id}")
                return None
                
        except Exception as e:
            logger.error(f"사용자 메타데이터 업데이트 오류: {str(e)}")
            return None
    
    def clear_expired_cache(self) -> int:
        """만료된 캐시 정리"""
        try:
            cleared_count = 0
            
            if self.redis_client:
                # Redis에서 만료된 키들 조회 및 삭제
                pattern = "user_metadata:*"
                keys = self.redis_client.keys(pattern)
                
                for key in keys:
                    cached_data = self.redis_client.get(key)
                    if cached_data:
                        cached_data = json.loads(cached_data)
                        if not self._is_cache_valid(cached_data):
                            self.redis_client.delete(key)
                            cleared_count += 1
            else:
                # 메모리 캐시에서 만료된 데이터 삭제
                expired_keys = []
                for house_id, cached_data in self.memory_cache.items():
                    if not self._is_cache_valid(cached_data):
                        expired_keys.append(house_id)
                
                for key in expired_keys:
                    del self.memory_cache[key]
                    cleared_count += 1
            
            logger.info(f"만료된 캐시 {cleared_count}개 정리 완료")
            return cleared_count
            
        except Exception as e:
            logger.error(f"캐시 정리 오류: {str(e)}")
            return 0
    
    def get_cache_stats(self) -> Dict[str, Any]:
        """캐시 통계 조회"""
        try:
            if self.redis_client:
                pattern = "user_metadata:*"
                keys = self.redis_client.keys(pattern)
                return {
                    "cache_type": "redis",
                    "total_cached_users": len(keys),
                    "cache_keys": keys[:10]  # 처음 10개만 반환
                }
            else:
                return {
                    "cache_type": "memory",
                    "total_cached_users": len(self.memory_cache),
                    "cached_house_ids": list(self.memory_cache.keys())
                }
        except Exception as e:
            logger.error(f"캐시 통계 조회 오류: {str(e)}")
            return {"error": str(e)}

# 전역 캐시 인스턴스
user_metadata_cache = UserMetadataCache()
