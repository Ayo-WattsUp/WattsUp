"""
사용자 메타데이터 캐싱 시스템
하루 동안 캐싱하고 매일 0시에 업데이트
"""
import json
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List  # NEW
import redis
from app.schemas.metadata import UserMetadata, UserMetadataRequest
from app.core.config import settings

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
            self.memory_device_index: Dict[str, str] = {}  # NEW: device_id -> house_id

    # ---------------------------
    # 키 유틸
    # ---------------------------
    def _get_cache_key(self, house_id: str) -> str:
        """캐시 키 생성 (오늘 스냅샷)"""
        return f"user_metadata:{house_id}"

    def _get_cache_key_for_day(self, house_id: str, day: str) -> str:  # NEW
        """
        특정 날짜 스냅샷 키 (옵션)
        - 기본 정책은 당일 스냅샷만 저장이지만, 필요하면 날짜별 저장을 쓸 수 있게 지원
        """
        return f"user_metadata:{house_id}:{day}"

    def _get_device_index_key(self, device_id: str) -> str:  # NEW
        """device_id -> house_id 매핑 키"""
        return f"device_index:{device_id}"
    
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

    # ---------------------------
    # 내부 헬퍼 (인덱싱/정규화)
    # ---------------------------
    def _index_devices(self, house_id: str, metadata: Dict[str, Any]) -> None:  # NEW
        """
        메타데이터의 appliances에 들어있는 deviceId들을 device_index에 반영.
        - Redis 사용 시: device_index:{device_id} -> house_id 저장 (TTL: 24h)
        - 메모리 사용 시: self.memory_device_index[device_id] = house_id
        """
        try:
            appliances: List[Dict[str, Any]] = (metadata or {}).get("appliances") or []
            if not isinstance(appliances, list):
                return
            for ap in appliances:
                if not isinstance(ap, dict):
                    continue
                dev_id = ap.get("deviceId") or ap.get("device_id")
                if not dev_id:
                    continue
                if self.redis_client:
                    self.redis_client.setex(
                        self._get_device_index_key(dev_id),
                        timedelta(days=1),
                        house_id
                    )
                else:
                    self.memory_device_index[dev_id] = house_id
        except Exception:
            logger.debug("디바이스 인덱싱 중 예외 발생", exc_info=True)

    def _load_house_snapshot(self, house_id: str) -> Optional[Dict[str, Any]]:  # NEW
        """하우스 메타 스냅샷(오늘)을 로드하고 dict로 반환 (없으면 None)"""
        cache_key = self._get_cache_key(house_id)
        if self.redis_client:
            raw = self.redis_client.get(cache_key)
            if not raw:
                return None
            return json.loads(raw)
        else:
            return self.memory_cache.get(house_id)

    # ---------------------------
    # 기존 API (house 기준)
    # ---------------------------
    def get_user_metadata(self, house_id: str) -> Optional[UserMetadata]:
        """사용자 메타데이터 조회 (캐시에서)"""
        try:
            cached = self._load_house_snapshot(house_id)
            if cached and self._is_cache_valid(cached):
                logger.info(f"사용자 메타데이터 조회: {house_id}")
                return UserMetadata(**cached["data"])
            logger.info(f"캐시에서 사용자 메타데이터를 찾을 수 없음: {house_id}")
            return None
        except Exception as e:
            logger.error(f"사용자 메타데이터 조회 오류: {str(e)}")
            return None
    
    def set_user_metadata(self, house_id: str, metadata: UserMetadata) -> bool:
        """사용자 메타데이터 저장 (캐시에)"""
        try:
            cache_key = self._get_cache_key(house_id)
            cache_data = {
                "data": metadata.dict(),
                "cached_date": datetime.now().isoformat(),
                "expires_at": (datetime.now() + timedelta(days=1)).isoformat()
            }
            # 저장
            if self.redis_client:
                self.redis_client.setex(
                    cache_key, 
                    timedelta(days=1), 
                    json.dumps(cache_data, default=str)
                )
                logger.info(f"Redis에 사용자 메타데이터 저장: {house_id}")
            else:
                self.memory_cache[house_id] = cache_data
                logger.info(f"메모리에 사용자 메타데이터 저장: {house_id}")

            # 디바이스 인덱스 업데이트
            self._index_devices(house_id, cache_data["data"])  # NEW
            return True
        except Exception as e:
            logger.error(f"사용자 메타데이터 저장 오류: {str(e)}")
            return False

    def update_user_metadata(self, house_id: str, request: UserMetadataRequest) -> Optional[UserMetadata]:
        """사용자 메타데이터 업데이트"""
        try:
            metadata = UserMetadata(
                houseId=request.houseId,
                houseType=request.houseType,
                appliances=request.appliances,
                temperature=request.temperature,
                windchill=request.windchill,
                humidity=request.humidity,
                updated_at=datetime.now()
            )
            if self.set_user_metadata(house_id, metadata):
                logger.info(f"사용자 메타데이터 업데이트 완료: {house_id}")
                return metadata
            else:
                logger.error(f"사용자 메타데이터 업데이트 실패: {house_id}")
                return None
        except Exception as e:
            logger.error(f"사용자 메타데이터 업데이트 오류: {str(e)}")
            return None

    # ---------------------------
    # NEW: device_id 기반 조회
    # ---------------------------
    def get_by_device(self, device_id: str) -> Optional[Dict[str, Any]]:  # NEW
        """
        device_id로 소속 house 스냅샷을 찾아 표준 dict를 반환.
        (feature_assembly에서 _coerce_to_daily_meta로 정규화함)
        반환 값 예:
        {
          "houseId": "...",
          "houseType": 1,
          "appliances": [...],
          "temperature": ...,
          "windchill": ...,
          "humidity": ...
        }
        """
        try:
            house_id = None
            if self.redis_client:
                house_id = self.redis_client.get(self._get_device_index_key(device_id))
            else:
                house_id = self.memory_device_index.get(device_id)

            # 인덱스가 없으면 전체를 훑어서 인덱싱(비정상 상황 대비)
            if not house_id:
                if self.redis_client:
                    # Redis에서는 키 패턴 조회
                    keys = self.redis_client.keys("user_metadata:*")
                    for k in keys:
                        raw = self.redis_client.get(k)
                        if not raw:
                            continue
                        snap = json.loads(raw)
                        apps = (snap.get("data") or {}).get("appliances") or []
                        if any((isinstance(ap, dict) and (ap.get("deviceId") == device_id or ap.get("device_id") == device_id)) for ap in apps):
                            # 키에서 house_id 추출
                            try:
                                _, hid = k.split("user_metadata:", 1)
                                house_id = hid
                                # 인덱스 보강
                                self.redis_client.setex(self._get_device_index_key(device_id), timedelta(days=1), house_id)
                                break
                            except Exception:
                                pass
                else:
                    for hid, snap in self.memory_cache.items():
                        apps = (snap.get("data") or {}).get("appliances") or []
                        if any((isinstance(ap, dict) and (ap.get("deviceId") == device_id or ap.get("device_id") == device_id)) for ap in apps):
                            house_id = hid
                            self.memory_device_index[device_id] = house_id
                            break

            if not house_id:
                return None

            snap = self._load_house_snapshot(house_id)
            if not snap or not self._is_cache_valid(snap):
                return None

            return snap["data"]
        except Exception:
            logger.error("get_by_device() 실패", exc_info=True)
            return None



    # ---------------------------
    # 유지 보수/통계
    # ---------------------------
    def clear_expired_cache(self) -> int:
        """만료된 캐시 정리"""
        try:
            cleared_count = 0
            if self.redis_client:
                pattern = "user_metadata:*"
                keys = self.redis_client.keys(pattern)
                for key in keys:
                    cached_data = self.redis_client.get(key)
                    if cached_data:
                        cached_data = json.loads(cached_data)
                        if not self._is_cache_valid(cached_data):
                            self.redis_client.delete(key)
                            cleared_count += 1
                # device_index는 TTL로 자연 만료
            else:
                expired_keys = []
                for house_id, cached_data in list(self.memory_cache.items()):
                    # 날짜 스냅샷을 memory_cache에 넣을 수 있으니 키 형태 체크
                    if house_id.startswith("user_metadata:") and isinstance(cached_data, dict):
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
                    "total_cached_users": len([k for k in keys if k.count(':') == 1]),  # 오늘 스냅샷 수
                    "cache_keys_sample": keys[:10],
                    "device_index_size": len(self.redis_client.keys("device_index:*")),
                }
            else:
                return {
                    "cache_type": "memory",
                    "total_cached_users": len([k for k in self.memory_cache.keys() if not k.count(':')]),  # 단순 추정
                    "cached_house_ids": [k for k in self.memory_cache.keys()][:10],
                    "device_index_size": len(self.memory_device_index),
                }
        except Exception as e:
            logger.error(f"캐시 통계 조회 오류: {str(e)}")
            return {"error": str(e)}

# 전역 캐시 인스턴스
user_metadata_cache = UserMetadataCache()
