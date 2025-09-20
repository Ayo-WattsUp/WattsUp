"""
사용자 메타데이터 캐시 (하루 1회, '오늘' 스냅샷만 저장)
- key: user_metadata:{houseId}
- 추가로 device_id -> houseId 역인덱스도 유지 (device_index:{deviceId})
"""
import json
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List

import redis
from app.core.config import settings
from app.schemas import UserMetadata  # <- 실제 스키마가 들어오는 JSON과 일치해야 함

logger = logging.getLogger(__name__)

class UserMetadataCache:
    def __init__(self, redis_url: str | None = None):
        redis_url = redis_url or settings.redis_url
        try:
            self.redis_client = redis.from_url(redis_url, decode_responses=True)
            self.redis_client.ping()
            logger.info("Redis 연결 성공")
        except Exception as e:
            logger.warning(f"Redis 연결 실패, 메모리 캐시 사용: {e}")
            self.redis_client = None
            self.memory_cache: Dict[str, Dict[str, Any]] = {}
            self.memory_device_index: Dict[str, str] = {}  # device_id -> house_id

    # ---- key helpers ----
    def _house_key(self, house_id: str) -> str:
        return f"user_metadata:{house_id}"

    def _dev_idx_key(self, device_id: str) -> str:
        return f"device_index:{device_id}"

    def _is_today(self, iso_ts: str) -> bool:
        try:
            return datetime.fromisoformat(iso_ts).date() == datetime.now().date()
        except Exception:
            return False

    # ---- write ----
    def set_user_metadata(self, house_id: str, metadata: UserMetadata) -> bool:
        """
        ingestion 작업이 비즈니스 서버에서 받아온 '오늘자' 메타데이터를
        사용자별로 저장할 때 호출.
        동시에 appliances[].deviceId를 인덱싱해 device_id -> house_id 매핑도 만든다.
        """
        try:
            payload = {
                "data": metadata.model_dump(),  # pydantic v2: model_dump()
                "cached_at": datetime.now().isoformat(),
                "expires_at": (datetime.now() + timedelta(days=1)).isoformat(),
            }

            # 저장 (TTL 24h)
            if self.redis_client:
                self.redis_client.setex(self._house_key(house_id), timedelta(days=1), json.dumps(payload))
            else:
                self.memory_cache[house_id] = payload

            # 디바이스 인덱스 생성/갱신
            try:
                apps: List[Dict[str, Any]] = payload["data"].get("appliances") or []
                for ap in apps:
                    dev_id = ap.get("deviceId") or ap.get("device_id")
                    if not dev_id:
                        continue
                    if self.redis_client:
                        self.redis_client.setex(self._dev_idx_key(dev_id), timedelta(days=1), house_id)
                    else:
                        self.memory_device_index[dev_id] = house_id
            except Exception:
                logger.debug("device index 생성 중 예외", exc_info=True)

            logger.info(f"[meta cached] house={house_id}")
            return True

        except Exception as e:
            logger.error(f"set_user_metadata 실패: {e}", exc_info=True)
            return False

    # ---- read ----
    def get_user_metadata(self, house_id: str) -> Optional[UserMetadata]:
        """
        추론/피처조립 시 하우스 단위로 읽을 때 사용.
        """
        try:
            if self.redis_client:
                raw = self.redis_client.get(self._house_key(house_id))
                if not raw:
                    return None
                blob = json.loads(raw)
            else:
                blob = self.memory_cache.get(house_id)
                if not blob:
                    return None

            if not self._is_today(blob.get("cached_at", "")):
                return None

            return UserMetadata(**blob["data"])  # 모델과 JSON 스키마가 일치해야 함
        except Exception as e:
            logger.error(f"get_user_metadata 실패: {e}")
            return None

    def get_by_device(self, device_id: str) -> Optional[Dict[str, Any]]:
        """
        추론/피처조립 시 device_id만 있을 때,
        역인덱스로 house_id를 찾고 해당 house의 '오늘' 메타데이터 dict를 반환.
        """
        try:
            house_id = None
            if self.redis_client:
                house_id = self.redis_client.get(self._dev_idx_key(device_id))
            else:
                house_id = self.memory_device_index.get(device_id)

            if not house_id:
                return None

            # 하우스 스냅샷 가져오기
            if self.redis_client:
                raw = self.redis_client.get(self._house_key(house_id))
                if not raw:
                    return None
                blob = json.loads(raw)
            else:
                blob = self.memory_cache.get(house_id)
                if not blob:
                    return None

            if not self._is_today(blob.get("cached_at", "")):
                return None

            return blob["data"]  # dict 형태로 반환 (필요시 UserMetadata로 감싸도 됨)

        except Exception as e:
            logger.error(f"get_by_device 실패: {e}")
            return None

    # ---- maintenance & stats ----
    def clear_expired_cache(self) -> int:
        """
        TTL 덕분에 Redis는 자연 만료됨.
        메모리 모드인 경우만 오늘자 아닌 것들 정리.
        """
        if self.redis_client:
            return 0
        removed = 0
        for k in list(self.memory_cache.keys()):
            if not self._is_today(self.memory_cache[k].get("cached_at", "")):
                self.memory_cache.pop(k, None)
                removed += 1
        return removed

    def get_cache_stats(self) -> Dict[str, Any]:
        if self.redis_client:
            keys = self.redis_client.keys("user_metadata:*")
            return {
                "cache_type": "redis",
                "cached_users_today": len(keys),
            }
        else:
            return {
                "cache_type": "memory",
                "cached_users_today": len(self.memory_cache),
                "device_index_size": len(self.memory_device_index),
            }

# 전역 인스턴스
user_metadata_cache = UserMetadataCache()
