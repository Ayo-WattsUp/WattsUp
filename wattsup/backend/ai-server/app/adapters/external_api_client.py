# app/adapters/external_api_client.py
"""
비즈니스/외부 API 클라이언트
- 사용자 메타데이터 조회
- (신규) 가구별 일일 전력(24h) 조회
- daily_pipeline에서 기대하는 BusinessAPIClient 인터페이스를 그대로 제공
"""
import aiohttp
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime
from app.core.config import settings

logger = logging.getLogger(__name__)


def _auth_headers(api_key: Optional[str]) -> Dict[str, str]:
    h = {}
    if api_key:
        h["Authorization"] = f"Bearer {api_key}"
    return h


class BusinessAPIClient:
    """
    daily_pipeline.py가 기대하는 클라이언트 인터페이스
    - fetch_all_users_metadata_today() -> List[Dict]
    - fetch_house_daily_power(house_id: str, day: 'YYYY-MM-DD') -> List[Dict]
    """

    def __init__(self, base_url: str = None, st_base_url: str = None, api_key: str = None):
        self.base_url = (base_url or settings.business_server_url or "").rstrip("/")
        self.st_base_url = (st_base_url or settings.st_daily_endpoint or "").rstrip("/")
        self.api_key = api_key or (getattr(settings, "business_server_api_key", None) or None)
        self.timeout = aiohttp.ClientTimeout(total=30)

    # --------------------------
    # 1) 모든 사용자 메타데이터 (당일)
    # --------------------------
    async def fetch_all_users_metadata_today(self) -> List[Dict[str, Any]]:
        """
        비즈니스 서버에서 모든 사용자 메타데이터를 한 번에 가져옴.
        반환 형태(파이프라인에서 기대):
        [
          {
            "houseId": "house_001",
            "houseType": 0,
            "appliances": [
              {
                "name": "TV",
                "deviceId": "st_dev_abc123",     # 스마트싱스 디바이스 ID
                "power_consumption": 150.0,
                "energy_efficiency": 0.85,
                "active_inactive": [1, 15, 20]
              },
              ...
            ],
            "temperature": 25.5,
            "windchill": 23.0,
            "humidity": 60.0
          }, ...
        ]
        """
        if not self.base_url:
            logger.error("[BusinessAPIClient] base_url 미설정 (BUSINESS_SERVER_URL). 빈 목록 반환.")
            return []

        url = f"{self.base_url}/api/users/metadata/all"
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status != 200:
                        text = await resp.text()
                        logger.error(f"[BusinessAPIClient] metadata/all 실패: {resp.status} {text}")
                        return []
                    data = await resp.json()
        except aiohttp.ClientError as e:
            logger.error(f"[BusinessAPIClient] 연결 오류: {e}")
            return []
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] 예외: {e}")
            return []

        # 유연 파싱 → 파이프라인이 기대하는 dict 형태로 정규화
        users = data if isinstance(data, list) else data.get("users", [])
        out: List[Dict[str, Any]] = []
        for u in users:
            try:
                appliances_in = u.get("appliances", []) or []
                appliances_out = []
                for ap in appliances_in:
                    appliances_out.append({
                        "name": ap.get("name", ""),
                        # 다양한 키 케이스 대응
                        "deviceId": ap.get("deviceId") or ap.get("device_id") or ap.get("stDeviceId") or "",
                        "power_consumption": float(ap.get("power_consumption", 0.0) or 0.0),
                        "energy_efficiency": float(ap.get("energy_efficiency", -1.0) or -1.0),
                        "active_inactive": ap.get("active_inactive") or [],  # [int hour...]
                    })

                out.append({
                    "houseId": u.get("houseId", ""),
                    "houseType": int(u.get("houseType", 1)),  # 0/1/2 등 숫자형으로 통일
                    "appliances": appliances_out,
                    "temperature": float(u.get("temperature", 0.0) or 0.0),
                    "windchill": float(u.get("windchill", 0.0) or 0.0),
                    "humidity": float(u.get("humidity", 0.0) or 0.0),
                    "fetched_at": datetime.utcnow().isoformat(),
                })
            except Exception as e:
                logger.warning(f"[BusinessAPIClient] 사용자 메타 정규화 실패, skip. raw={u} err={e}")
                continue

        return out

    # --------------------------
    # 2) 가구별 일일 전력(24h) 조회
    # --------------------------
    async def fetch_house_daily_power(self, house_id: str, day: str) -> List[Dict[str, Any]]:
        """
        스마트싱스(또는 비즈니스 서버 프록시)에서 특정 가구의 해당 날짜 24시각 전력을 가져옴.
        반환 형태(파이프라인에서 기대):
        [
          {"device_id": "st_xxx", "date": "YYYY-MM-DD", "hourly_wh": [24 floats]},
          ...
        ]
        """
        if not self.st_base_url:
            logger.error("[BusinessAPIClient] st_daily_endpoint 미설정. 빈 목록 반환.")
            return []

        # 가장 일반적인 쿼리패턴으로 시도 (서버에 맞게 조정 가능)
        url = f"{self.st_base_url}?houseId={house_id}&date={day}"
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status != 200:
                        text = await resp.text()
                        logger.error(f"[BusinessAPIClient] daily power 실패: {resp.status} {text}")
                        return []
                    data = await resp.json()
        except aiohttp.ClientError as e:
            logger.error(f"[BusinessAPIClient] ST 연결 오류: {e}")
            return []
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] ST 예외: {e}")
            return []

        items = data if isinstance(data, list) else data.get("devices") or data.get("items") or []
        out: List[Dict[str, Any]] = []

        for it in items:
            # 다양한 키 케이스 허용
            dev = (it.get("device_id") or it.get("deviceId") or it.get("stDeviceId") or "").strip()
            d   = (it.get("date") or it.get("day") or day)
            hours = (
                it.get("hourly_wh") or it.get("hourlyWh")
                or it.get("hours") or it.get("wh")
            )

            # 혹시 디바이스별로 {"00":x, "01":y, ...} 형태일 경우 (유연 파싱)
            if isinstance(hours, dict):
                try:
                    hours = [float(hours[str(h)].get("wh", hours[str(h)])) for h in range(24)]
                except Exception:
                    # 키가 "0".."23" 또는 int일 수도 있음
                    hours = [float(hours.get(str(h), hours.get(h, 0.0))) for h in range(24)]

            if not dev or not isinstance(hours, list) or len(hours) != 24:
                logger.warning(f"[BusinessAPIClient] 잘못된 전력 항목, skip: {it}")
                continue

            try:
                out.append({
                    "device_id": dev,
                    "date": d,
                    "hourly_wh": [float(x) for x in hours],
                })
            except Exception:
                logger.warning(f"[BusinessAPIClient] hourly 파싱 실패, skip: {it}")
                continue

        return out

    # --------------------------
    # 헬스체크 (옵션)
    # --------------------------
    async def health_check(self) -> bool:
        try:
            if not self.base_url:
                return False
            url = f"{self.base_url}/health"
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as s:
                async with s.get(url) as r:
                    return r.status == 200
        except Exception:
            return False
