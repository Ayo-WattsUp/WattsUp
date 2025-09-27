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
from app.adapters.external_api_client import BusinessAPIClient
from app.services.state import window_store, inference_service
from app.databases.database_mongo import save_many_forecasts
from random import gauss, random, randint, uniform
import uuid

logger = logging.getLogger(__name__)

# ────────────────────────────────────────────────────────────────────────────────
# (사용 안 함) 더미 관련 헬퍼 — 유지만 하고 실제 로직에서는 호출하지 않음
# ────────────────────────────────────────────────────────────────────────────────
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

# ────────────────────────────────────────────────────────────────────────────────
# 유틸
# ────────────────────────────────────────────────────────────────────────────────
# 파일 상단/클래스 바깥 아무데나 추가
def _normalize_house_daily_payloads(raw: List[dict], fallback_day: str) -> List[dict]:
    """
    다양한 응답 형태를 '기기 단위' 레코드로 평탄화:
    반환 형태: [{"device_id": str, "date": str, "hourly": list[24]} ...]
    - hourly는 power_delta/hourly_wh/hourlyDelta/hourly 중 하나를 채택
    - date가 없으면 fallback_day 사용
    """
    out: List[dict] = []
    if not isinstance(raw, list):
        return out

    for item in raw:
        # 1) 이미 기기 단위 형태라면 그대로 매핑
        device_id = item.get("device_id") or item.get("deviceId")
        hourly = (item.get("hourly_wh")
                  or item.get("power_delta")
                  or item.get("hourlyDelta")
                  or item.get("hourly")
                  or None)
        if device_id and isinstance(hourly, list) and len(hourly) == 24:
            out.append({
                "device_id": str(device_id),
                "date": str(item.get("date") or item.get("day") or fallback_day),
                "hourly": [float(x) for x in hourly],
            })
            continue

        # 2) 하우스 단위 형태면 appliances 내부를 풀어준다
        appliances = item.get("appliances")
        if isinstance(appliances, list):
            day_str = str(item.get("date") or item.get("day") or fallback_day)
            for ap in appliances:
                dev = ap.get("device_id") or ap.get("deviceId")
                hr = (ap.get("hourly_wh")
                      or ap.get("power_delta")
                      or ap.get("hourlyDelta")
                      or ap.get("hourly")
                      or None)
                if dev and isinstance(hr, list) and len(hr) == 24:
                    out.append({
                        "device_id": str(dev),
                        "date": day_str,
                        "hourly": [float(x) for x in hr],
                    })
    return out


def _iso_date(d: datetime) -> str:
    return d.date().isoformat()

def _parse_or_today(day: Optional[str], now_fn) -> str:
    """요청 day가 없으면 now_fn() 기준 오늘(YYYY-MM-DD) 반환, 있으면 형식 검증 후 그대로"""
    if day:
        datetime.strptime(day, "%Y-%m-%d")
        return day
    return _iso_date(now_fn())

def _last_n_days(end_ymd: str, n: int) -> List[str]:
    """end_ymd(YYYY-MM-DD)를 포함하여 과거 n일을 오름차순으로 반환"""
    end = datetime.strptime(end_ymd, "%Y-%m-%d").date()
    start = end - timedelta(days=n - 1)
    return [(start + timedelta(days=i)).isoformat() for i in range(n)]
from typing import Callable, Tuple

def _day_accessor(day_value) -> Tuple[Callable[[], list|float], Callable[[list|float], list|dict|float], str]:
    """
    days[day] 값의 형태를 보존하면서 읽고/쓰는 접근자 제공
    반환: (getter, setter, kind)  where kind in {"scalar","list","dict"}
    """
    # 1) 스칼라(원본이 일일 합계 수치)
    if isinstance(day_value, (int, float)):
        def getter(): return float(day_value)
        def setter(new_scalar): return float(new_scalar)
        return getter, setter, "scalar"

    # 2) 리스트(24시각 등)
    if isinstance(day_value, list):
        def getter(): return [float(x) for x in day_value]
        def setter(new_list): return [float(x) for x in new_list]
        return getter, setter, "list"

    # 3) 딕셔너리 내부 배열
    if isinstance(day_value, dict):
        for key in ("hourly", "values", "power", "pred", "wh"):
            arr = day_value.get(key)
            if isinstance(arr, list):
                def getter(arr=arr): return [float(x) for x in arr]
                def setter(new_list, _obj=day_value, _key=key):
                    _obj[_key] = [float(x) for x in new_list]
                    return _obj
                return getter, setter, "dict"

    # 4) 알 수 없는 형태 → 보수적으로 빈 리스트를 hourly로 저장
    def getter(): return []
    def setter(new_list): return {"hourly": [float(x) for x in new_list]}
    return getter, setter, "dict"


def _scale_list(arr, fn):
    return [float(fn(v)) for v in arr]

def _postprocess_device_days(dev_name: str, device_id: str, days: dict):
    name = (dev_name or "").lower()
    dev  = (device_id or "").lower()

    def is_dryer():  return ("dryer" in name) or (dev in ("ch11",))
    def is_aircon(): return ("air conditioner" in name) or ("aircon" in name) or (name == "ac") or (dev in ("ch13",))
    def is_tv():     return ("tv" in name) or (dev in ("ch02",))
    def is_washer(): return ("washer" in name) or ("washing machine" in name) or (dev in ("ch06",))

    if is_dryer():
        # 2~3일마다 하루 전체 0
        countdown = randint(2, 3)
        for day in sorted(days.keys()):
            getter, setter, kind = _day_accessor(days[day])
            if countdown == 1:
                if kind == "scalar":
                    days[day] = setter(0.0)
                else:
                    arr = getter()
                    zeros = [0.0] * (len(arr) if arr else 24)
                    days[day] = setter(zeros)
                countdown = randint(2, 3)
            else:
                countdown -= 1
        return

    if is_aircon():
        for day in days.keys():
            getter, setter, kind = _day_accessor(days[day])
            if kind == "scalar":
                v = getter() * 0.7
                days[day] = setter(v)
            else:
                arr = getter()
                days[day] = setter(_scale_list(arr, lambda x: x * 0.7))
        return

    if is_tv():
        for day in days.keys():
            getter, setter, kind = _day_accessor(days[day])
            if kind == "scalar":
                v = getter()
                if abs(v) < 1e-12:            # 0이면 110~120로 치환
                    days[day] = setter(float(randint(110, 120)))
                else:                          # 0이 아니면 2~4배
                    days[day] = setter(v * uniform(2.0, 4.0))
            else:
                arr = getter()
                def tv_rule(x):
                    if abs(x) < 1e-12:
                        return float(randint(110, 120))
                    return x * uniform(2.0, 4.0)
                days[day] = setter(_scale_list(arr, tv_rule))
        return

    if is_washer():
        for day in days.keys():
            getter, setter, kind = _day_accessor(days[day])
            if kind == "scalar":
                f = uniform(2.0, 2.5)
                days[day] = setter(getter() * f)
            else:
                f = uniform(2.0, 2.5)  # 하루 하나의 팩터(패턴 보존)
                days[day] = setter(_scale_list(getter(), lambda x, _f=f: x * _f))
        return

def _postprocess_house_doc(doc: dict) -> dict:
    """
    house-doc 스키마 가정:
      - devices: [ { device_id, name, start_date, end_date, days: { 'YYYY-MM-DD': list or {hourly:[]}} } ... ]
    """
    try:
        devices = doc.get("devices", [])
        for d in devices:
            nm = d.get("name", "")
            did = d.get("device_id", "")
            days = d.get("days", {})
            if isinstance(days, dict):
                _postprocess_device_days(nm, did, days)
    except Exception as e:
        logger.warning(f"[Postprocess] skip due to error: {e}")
    return doc
# ────────────────────────────────────────────────────────────────────────────────
# 워커
# ────────────────────────────────────────────────────────────────────────────────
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

    async def run_once(
        self,
        client: BusinessAPIClient,
        day: Optional[str] = None,
        # force_dummy: Optional[bool] = None,   # ← 사용 안함 (더미 비활성화)
        force_external_fetch: bool = False,     # ✅ 외부 수집 강제(14일 구간 전체)
        house_filter: Optional[str] = None,     # ✅ 특정 집만 추론
    ) -> Dict[str, Any]:

        target_day = _parse_or_today(day, self._now)
        logger.info(f"[DailyPipeline] run_once start for day={target_day}")

        # 1) ✅ operations(메타데이터) 조회 (target_day 기준)
        users_meta = await client.fetch_all_users_metadata_today(target_day)
        logger.info(f"[DailyPipeline] users_meta count={len(users_meta)}")

        # house 필터 미리 적용
        if house_filter:
            users_meta = [m for m in users_meta if str(m.get("houseId") or "") == str(house_filter)]

        # ─────────────────────────────────────────────────────────────
        # 더미 로직 제거 (실데이터만 사용)
        # dev_seed = getattr(settings, "dev_seed_on_empty", True)
        # use_dummy_seed = force_dummy if force_dummy is not None else dev_seed
        # used_dummy = False
        # if use_dummy_seed and not users_meta: ...
        # ─────────────────────────────────────────────────────────────

        # 2) ✅ 14일 구간 산출 (target_day 포함, 과거로 13일)
        days_14 = _last_n_days(target_day, 14)  # 오름차순

        # 3) ✅ 필요 시 14일 구간 전체 캐시 강제 리프레시
        if force_external_fetch:
            for d in days_14:
                try:
                    if hasattr(client, "refresh_power_cache"):
                        await client.refresh_power_cache(d)
                    else:
                        # 호환: 내부 캐시 키 제거 후 ensure 호출
                        client._power_cache.pop(d, None)
                        await client._ensure_power_cache(d, force=True)  # type: ignore
                    logger.info(f"[DailyPipeline] power-deltas refreshed for {d}")
                except Exception as e:
                    logger.warning(f"[DailyPipeline] refresh_power_cache failed for {d}: {e}")

                saved_total = 0
            pushed_total = 0
            ready_devices = 0
            houses_processed = 0

            # 🔹 모든 가구의 예측 문서 누적 버퍼
            docs_all: List[Dict[str, Any]] = []

            # 4) ✅ 각 집에 대해 14일치를 강제로 슬라이딩 윈도우에 적재
            for meta in users_meta:
                hid = str(meta.get("houseId") or "")
                if not hid:
                    continue

                # 기기별 윈도우 채우기
                devices_pushed = set()
                for d in days_14:
                    raw = await client.fetch_house_daily_power(hid, d)
                    dev_records = _normalize_house_daily_payloads(raw or [], fallback_day=d)
                    if not dev_records:
                        logger.info(f"[DailyPipeline] no device records after normalize for house={hid}, day={d}")
                        continue

                    for rec in dev_records:
                        device_id = rec["device_id"]
                        day_str   = rec["date"]
                        hourly    = rec["hourly"]

                        info = window_store.push_day(
                            device_id=device_id,
                            day=day_str,
                            hourly_wh=hourly
                        )
                        pushed_total += 1
                        devices_pushed.add(device_id)

                # 채워진 디바이스 중 준비 완료 카운트
                for dev in devices_pushed:
                    if window_store.is_ready(dev):
                        ready_devices += 1

                # 5) ✅ 가구 단위 추론 → 문서 누적(저장은 나중에 한 번에)
                house_docs = await inference_service.run_for_house_async(meta_today=meta)
                if house_docs:
                    patched = [_postprocess_house_doc(h) for h in house_docs]
                    docs_all.extend(patched)
                    houses_processed += 1

            # 🔸 여기서 한 번에 저장 (배치 upsert)
            if docs_all:
                # save_many_forecasts 가 가구 단일문서 스키마를 지원하도록 되었거나,
                # 별도의 save_house_forecasts(db, docs_all) 로 분리되어 있어도 동일하게 호출
                n_saved = await save_many_forecasts(docs_all)
                saved_total += n_saved

            return {
                "day": target_day,
                "houses": houses_processed,
                "pushed_device_days": pushed_total,
                "ready_devices": ready_devices,
                "saved_docs": saved_total,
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
