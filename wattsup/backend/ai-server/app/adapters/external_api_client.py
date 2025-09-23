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
    h = {"Content-Type": "application/json"}
    if api_key:
        h["Authorization"] = f"Bearer {api_key}"
    return h


class BusinessAPIClient:
    """
    daily_pipeline.py가 기대하는 인터페이스
      - fetch_all_users_metadata_today() -> List[Dict]
      - fetch_house_daily_power(house_id: str, day: 'YYYY-MM-DD') -> List[Dict]
    구현은 내부적으로 '하루치 전체 조회'를 사용하고 per-house는 캐시로 서빙
    """

    def __init__(self,
                 base_url: str | None = None,
                 st_base_url: str | None = None,  # deprecated
                 api_key: str | None = None):
        # self.business_url = (settings.business_server_url or "").rstrip("/")
        self.base_url = (settings.st_server_url or "").rstrip("/")
        self.api_key = api_key or getattr(settings, "business_server_api_key", None)
        self.timeout = aiohttp.ClientTimeout(total=60)

        # 엔드포인트 템플릿 (env에 없으면 기본 경로 사용)
        self.ops_url_tpl = (
            getattr(settings, "smart_ops_endpoint", None)
            or f"{self.base_url}/smart/daily/operations/{{date}}"
        )
        self.deltas_url_tpl = (
            getattr(settings, "smart_power_deltas_endpoint", None)
            or f"{self.base_url}/smart/daily/power-deltas/{{date}}"
        )

        # power-deltas 전체 조회 캐시: { "YYYY-MM-DD": { houseId: [ {device_id,date,hourly_wh}, ... ] } }
        self._power_cache: Dict[str, Dict[str, List[Dict[str, Any]]]] = {}

    async def close(self):
        """호환용 (세션을 내부에서 매번 열어 닫으므로 실제 할 일은 없음)"""
        return None

    # ------------------------------------------------------------------
    # 1) 하루치 전체 사용자 메타데이터(operations) 조회
    # ------------------------------------------------------------------
    async def fetch_all_users_metadata_today(self, day: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        /smart/daily/operations/:date
        반환을 파이프라인이 기대하는 스키마로 정규화
        """
        if not self.base_url:
            logger.error("[BusinessAPIClient] base_url 미설정. 빈 목록 반환.")
            return []

        day = day or date.today().isoformat()
        url = self.ops_url_tpl.format(date=day)
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status != 200:
                        text = await resp.text()
                        logger.error(f"[BusinessAPIClient] operations 전체 조회 실패: {resp.status} {text}")
                        return []
                    data = await resp.json()
        except aiohttp.ClientError as e:
            logger.error(f"[BusinessAPIClient] operations 연결 오류: {e}")
            return []
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] operations 예외: {e}")
            return []

        # 예상 응답 형식: { houses: [ { houseId, appliances: [ { name, deviceId, active_inactive?... } ] } ] }
        houses = data.get("houses", data if isinstance(data, list) else [])
        out: List[Dict[str, Any]] = []

        for h in houses:
            house_id = str(h.get("houseId") or "")
            if not house_id:
                continue

            apps_in = h.get("appliances", []) or []
            apps_out: List[Dict[str, Any]] = []
            for ap in apps_in:
                # active_inactive는 다양한 키에 대응
                active = (
                    ap.get("active_inactive")
                    or ap.get("operations")
                    or ap.get("opHours")
                    or []
                )
                # 에너지/소비 관련 값은 없을 수 있으므로 기본값 처리
                apps_out.append({
                    "name": ap.get("name", "") or "",
                    "deviceId": ap.get("deviceId") or ap.get("device_id") or ap.get("stDeviceId") or "",
                    "power_consumption": float(ap.get("power_consumption", 0.0) or 0.0),
                    "energy_efficiency": float(ap.get("energy_efficiency", -1.0) or -1.0),
                    "active_inactive": active,
                })

            out.append({
                "houseId": house_id,
                "houseType": int(h.get("houseType", 1) or 1),
                "appliances": apps_out,
                # 날씨 값이 없다면 0으로 채움
                "temperature": float(h.get("temperature", 0.0) or 0.0),
                "windchill": float(h.get("windchill", 0.0) or 0.0),
                "humidity": float(h.get("humidity", 0.0) or 0.0),
                "fetched_at": datetime.utcnow().isoformat(),
            })

        logger.info(f"[BusinessAPIClient] operations 정규화 완료 houses={len(out)} day={day}")
        return out

    async def refresh_power_cache(self, day: str) -> None:
        """해당 날짜의 power-deltas 캐시를 강제로 갱신."""
        # 캐시 제거 후 다시 로드
        self._power_cache.pop(day, None)
        await self._ensure_power_cache(day, force=True)

    async def clear_cache(self, day: Optional[str] = None) -> None:
        """(옵션) 전체/특정일 캐시 지우기."""
        if day is None:
            self._power_cache.clear()
        else:
            self._power_cache.pop(day, None)
    # ------------------------------------------------------------------
    # 2) 하루치 전체 power-deltas를 미리 받아 캐싱 → per-house 서빙
    # ------------------------------------------------------------------
    async def _ensure_power_cache(self, day: str, force: bool = False) -> None:
        if not force and day in self._power_cache:
            return
        # 나머지 본문 동일, 다만 맨 앞에서 force일 때는 기존 캐시 삭제
        if force:
            self._power_cache.pop(day, None)
            
        if day in self._power_cache:
            return

        if not self.base_url:
            logger.error("[BusinessAPIClient] base_url 미설정. power-deltas 캐시 생성 불가.")
            self._power_cache[day] = {}
            return

        url = self.deltas_url_tpl.format(date=day)
        headers = _auth_headers(self.api_key)

        try:
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as resp:
                    if resp.status != 200:
                        text = await resp.text()
                        logger.error(f"[BusinessAPIClient] power-deltas 전체 조회 실패: {resp.status} {text}")
                        self._power_cache[day] = {}
                        return
                    data = await resp.json()
        except aiohttp.ClientError as e:
            logger.error(f"[BusinessAPIClient] power-deltas 연결 오류: {e}")
            self._power_cache[day] = {}
            return
        except Exception as e:
            logger.exception(f"[BusinessAPIClient] power-deltas 예외: {e}")
            self._power_cache[day] = {}
            return

        # 예상 응답 형식 (예시):
        # { houses: [ { houseId, appliances: [ { name, deviceId, power_delta: [24] } ] } ] }
        houses = data.get("houses", data if isinstance(data, list) else [])
        by_house: Dict[str, List[Dict[str, Any]]] = {}

        for h in houses:
            house_id = str(h.get("houseId") or "")
            if not house_id:
                continue
            payloads: List[Dict[str, Any]] = []

            for ap in (h.get("appliances", []) or []):
                dev = (ap.get("deviceId") or ap.get("device_id") or ap.get("stDeviceId") or "").strip()
                hours = (
                    ap.get("power_delta")
                    or ap.get("hourly_wh")
                    or ap.get("hours")
                    or []
                )

                # dict 형태 ({"00":x,...})도 허용
                if isinstance(hours, dict):
                    try:
                        hours = [float(hours[str(hh)].get("wh", hours[str(hh)])) for hh in range(24)]
                    except Exception:
                        hours = [float(hours.get(str(hh), hours.get(hh, 0.0))) for hh in range(24)]

                if not dev or not isinstance(hours, list) or len(hours) != 24:
                    logger.warning(f"[BusinessAPIClient] 잘못된 power-delta 항목 skip: {ap}")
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
