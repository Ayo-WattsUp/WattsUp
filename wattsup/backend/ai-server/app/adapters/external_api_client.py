# app/adapters/external_api_client.py
"""
비즈니스/외부 API 클라이언트
- 사용자 메타데이터(operations) 하루치 전체 조회
- 스마트싱스 전력변화량(power-deltas) 하루치 전체 조회 후 캐시 → per-house 제공
- daily_pipeline에서 기대하는 인터페이스는 동일 유지
"""
from __future__ import annotations
import aiohttp
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime, date
from app.core.config import settings

logger = logging.getLogger(__name__)


def _auth_headers(api_key: Optional[str]) -> Dict[str, str]:
    h = {
        "Accept": "application/json",          # 추가
        "Content-Type": "application/json",    # GET에도 무해하지만 Accept가 더 중요
    }
    if api_key:
        h["Authorization"] = f"Bearer {api_key}"
    return h


class BusinessAPIClient:
    def __init__(
        self,
        base_url: str | None = None,
        st_base_url: str | None = None,  # deprecated
        api_key: str | None = None
    ):
        # ✅ URL 우선순위 정리: 인자 > settings.business_server_url > settings.st_server_url
        self.base_url = (
            (base_url or getattr(settings, "st_server_url", None) or getattr(settings, "st_server_url", ""))
            
        ).rstrip("/")
        self.api_key = api_key or getattr(settings, "business_server_api_key", None)
        self.timeout = aiohttp.ClientTimeout(total=60)

        self.ops_url_tpl = (
            # getattr(settings, "smart_ops_endpoint", None)
            # or 
            f"https://j13a201a.p.ssafy.io/smart/daily/operations/{{date}}"
        )
        self.deltas_url_tpl = (
            # getattr(settings, "smart_power_deltas_endpoint", None)
            # or 
            f"https://j13a201a.p.ssafy.io/smart/daily/power-deltas/{{date}}"
        )

        self._power_cache: Dict[str, Dict[str, List[Dict[str, Any]]]] = {}

    # 공통: 최상위 래퍼(data)에 들어있는 payload 추출
    @staticmethod
    def _unwrap(json_obj: Any) -> Dict[str, Any]:
        if not isinstance(json_obj, dict):
            return {}
        payload = json_obj.get("data", json_obj)  # ✅ data 래퍼 대응
        if not isinstance(payload, dict):
            return {}
        return payload

    async def fetch_all_users_metadata_today(self, day: Optional[str] = None) -> List[Dict[str, Any]]:
        if not self.base_url:
            logger.error("[BusinessAPIClient] base_url 미설정. 빈 목록 반환.")
            return []

        day = day or date.today().isoformat()
        url = self.ops_url_tpl.format(date=day)
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status == 404:
                        logger.info(f"[BusinessAPIClient] operations {day}: 데이터 없음(404).")
                        return []
                    if resp.status != 200:
                        text = await resp.text()
                        logger.warning(f"[BusinessAPIClient] operations 조회 실패: {resp.status} {text[:300]}")
                        return []
                    raw = await resp.json()
                    print(raw)
        except aiohttp.ClientError as e:
            logger.warning(f"[BusinessAPIClient] operations 연결 오류: {e}")
            return []
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] operations 예외: {e}")
            return []

        payload = self._unwrap(raw)
        houses = payload.get("houses", [])
        out: List[Dict[str, Any]] = []

        for h in houses or []:
            house_id = str(h.get("houseId") or "")
            if not house_id:
                continue

            apps_out: List[Dict[str, Any]] = []
            for ap in (h.get("appliances", []) or []):
                active = (
                    ap.get("active_inactive")
                    or ap.get("operations")
                    or ap.get("opHours")
                    or []
                )
                # 문자열/None 안전 변환
                def _to_float(x, default=0.0):
                    try:
                        return float(x)
                    except Exception:
                        return float(default)

                apps_out.append({
                    "name": ap.get("name", "") or "",
                    "deviceId": ap.get("deviceId") or ap.get("device_id") or ap.get("stDeviceId") or "",
                    "power_consumption": _to_float(ap.get("power_consumption", 0.0)),
                    "energy_efficiency": _to_float(ap.get("energy_efficiency", -1.0), -1.0),
                    "active_inactive": active,
                })

            out.append({
                "houseId": house_id,
                "houseType": int(h.get("houseType", 1) or 1),
                "appliances": apps_out,
                "temperature": float(payload.get("temperature", 0.0) or 0.0),
                "windchill": float(payload.get("windchill", 0.0) or 0.0),
                "humidity": float(payload.get("humidity", 0.0) or 0.0),
                "fetched_at": datetime.utcnow().isoformat(),
            })

        logger.info(f"[BusinessAPIClient] operations 정규화 완료 houses={len(out)} day={day}")
        return out

    async def _ensure_power_cache(self, day: str, force: bool = False) -> None:
        if not force and day in self._power_cache:
            return
        if force:
            self._power_cache.pop(day, None)

        if not self.base_url:
            logger.error("[BusinessAPIClient] base_url 미설정. power-deltas 캐시 생성 불가.")
            self._power_cache[day] = {}
            return

        url = self.deltas_url_tpl.format(date=day)
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status == 404:
                        logger.info(f"[BusinessAPIClient] power-deltas {day}: 데이터 없음(404).")
                        self._power_cache[day] = {}
                        return
                    if resp.status != 200:
                        text = await resp.text()
                        logger.warning(f"[BusinessAPIClient] power-deltas 조회 실패: {resp.status} {text[:300]}")
                        self._power_cache[day] = {}
                        return
                    raw = await resp.json()
                    print(raw)
        except aiohttp.ClientError as e:
            logger.warning(f"[BusinessAPIClient] power-deltas 연결 오류: {e}")
            self._power_cache[day] = {}
            return
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] power-deltas 예외: {e}")
            self._power_cache[day] = {}
            return

        payload = self._unwrap(raw)
        houses = payload.get("houses", payload if isinstance(payload, list) else [])
        by_house: Dict[str, List[Dict[str, Any]]] = {}

        for h in houses or []:
            house_id = str(h.get("houseId") or "")
            if not house_id:
                continue

            payloads: List[Dict[str, Any]] = []
            for ap in (h.get("appliances", []) or []):
                dev = (ap.get("deviceId") or ap.get("device_id") or ap.get("stDeviceId") or "").strip()
                hours = ap.get("power_delta") or ap.get("hourly_wh") or ap.get("hours") or []

                if isinstance(hours, dict):
                    try:
                        # {"00": {"wh": 0}, ...} or {"00": 0, ...} 모두 허용
                        hours = [float(hours[str(hh)].get("wh", hours[str(hh)])) for hh in range(24)]
                    except Exception:
                        hours = [float(hours.get(str(hh), hours.get(hh, 0.0))) for hh in range(24)]

                if not dev or not isinstance(hours, list) or len(hours) != 24:
                    logger.warning(f"[BusinessAPIClient] 잘못된 power-delta 항목 skip: device={dev} len={len(hours) if isinstance(hours, list) else 'N/A'}")
                    continue

                payloads.append({
                    "device_id": dev,
                    "date": day,
                    "hourly_wh": [float(x) for x in hours],
                })

            by_house[house_id] = payloads

        self._power_cache[day] = by_house
        logger.info(f"[BusinessAPIClient] power-deltas 캐시 구축 완료 houses={len(by_house)} day={day}")

    # 파이프라인이 호출하는 per-house API (내부적으로는 캐시 사용)
    async def fetch_house_daily_power(self, house_id: str, day: str) -> List[Dict[str, Any]]:
        await self._ensure_power_cache(day)
        return self._power_cache.get(day, {}).get(house_id, [])

    # (선택) 헬스체크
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


    async def close(self) -> None:
        """Compatibility no-op: this client does not hold a persistent session."""
        return None