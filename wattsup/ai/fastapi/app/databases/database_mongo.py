import os
import logging
from datetime import datetime, date, timedelta, timezone
from typing import Any, Dict, List, Optional

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase, AsyncIOMotorCollection
from pymongo import ASCENDING, DESCENDING

logger = logging.getLogger(__name__)

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB = os.getenv("MONGODB_DB")
MONGODB_COLL = os.getenv("MONGODB_FORECAST_COLL")

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None
_coll: Optional[AsyncIOMotorCollection] = None


# ---------- init / close ----------
async def init_mongo() -> None:
    """앱 시작 시 1회 호출"""
    global _client, _db, _coll
    if _client:
        return
    _client = AsyncIOMotorClient(MONGODB_URI)
    _db = _client[MONGODB_DB]
    _coll = _db[MONGODB_COLL]
    await _ensure_indexes()
    logger.info(f"[Mongo] connected db={MONGODB_DB} coll={MONGODB_COLL}")

async def close_mongo() -> None:
    """앱 종료 시 1회 호출"""
    global _client, _db, _coll
    if _client:
        _client.close()
    _client = None
    _db = None
    _coll = None

def _coll_or_raise() -> AsyncIOMotorCollection:
    if _coll is None:
        raise RuntimeError("Mongo not initialized. Call init_mongo() first.")
    return _coll

async def _ensure_indexes() -> None:
    coll = _coll_or_raise()
    # 디바이스당 문서 1개 보장
    await coll.create_index([("device_id", ASCENDING)], unique=True, name="uniq_device")
    # 운영 편의(선택)
    await coll.create_index([("generated_at", DESCENDING)], name="idx_generated_at_desc")
    await coll.create_index([("userId", ASCENDING)], name="idx_user")


# ---------- helpers ----------
def _now_utc() -> datetime:
    return datetime.now(timezone.utc)

def _to_utc(dt: Optional[datetime]) -> datetime:
    if isinstance(dt, datetime):
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    return _now_utc()

def _validate_and_cast_days(days: Dict[str, Any]) -> Dict[str, float]:
    if not isinstance(days, dict):
        raise ValueError("'days' must be a dict of 'YYYY-MM-DD' -> float")
    out: Dict[str, float] = {}
    for k, v in days.items():
        # YYYY-MM-DD 간단 검증
        if not isinstance(k, str) or len(k) != 10 or k[4] != "-" or k[7] != "-":
            raise ValueError(f"Invalid date key: {k} (expected 'YYYY-MM-DD')")
        out[k] = float(v)
    return out

def _prune_future_only(doc: Dict[str, Any], today: Optional[date] = None) -> None:
    """오늘(포함) 이후 데이터만 남기고 구간 메타 보정"""
    if today is None:
        today = _now_utc().date()

    days = _validate_and_cast_days(doc.get("days", {}))
    future_items = [(d, val) for d, val in days.items() if date.fromisoformat(d) >= today]
    future_items.sort(key=lambda x: x[0])

    if not future_items:
        doc["days"] = {}
        doc["start_date"] = today.isoformat()
        doc["end_date"] = today.isoformat()
        doc["horizon_days"] = 0
        # model.prediction_length도 0으로 맞춤
        model = dict(doc.get("model", {}))
        model["name"] = model.get("name", "MultiChannelTFT")
        model["version"] = model.get("version", "v1")
        model["prediction_length"] = 0
        doc["model"] = model
        return

    new_days = {d: v for d, v in future_items}
    doc["days"] = new_days
    doc["start_date"] = next(iter(new_days.keys()))
    doc["end_date"] = list(new_days.keys())[-1]
    doc["horizon_days"] = len(new_days)

    model = dict(doc.get("model", {}))
    model["name"] = model.get("name", "MultiChannelTFT")
    model["version"] = model.get("version", "v1")
    model["prediction_length"] = len(new_days)
    doc["model"] = model


# ---------- public: build & save ----------
def build_daily_doc(
    *,
    device_id: str,
    start_date: date,
    yhat_daily_wh: List[float],
    user_id: Optional[str] = None,
    name: Optional[str] = None,  # 예: "TV" 또는 "ch01"
    model_version: str = "v1",
    generated_at: Optional[datetime] = None,
) -> Dict[str, Any]:
    """
    모델 출력(리스트) → Mongo 저장 문서로 변환
    """
    days_map = {
        (start_date + timedelta(days=i)).isoformat(): float(yhat_daily_wh[i])
        for i in range(len(yhat_daily_wh))
    }
    doc: Dict[str, Any] = {
        "device_id": device_id,
        "userId": user_id,
        "name": name,
        "generated_at": _to_utc(generated_at),
        "model": {
            "name": "MultiChannelTFT",
            "version": model_version,
            "prediction_length": len(yhat_daily_wh),
        },
        "horizon_days": len(yhat_daily_wh),
        "start_date": start_date.isoformat(),
        "end_date": (start_date + timedelta(days=len(yhat_daily_wh) - 1)).isoformat(),
        "days": days_map,
        "updated_at": _now_utc(),
        "created_at": _now_utc(),  # replace-one이므로 매번 갱신됨(필요 없으면 제거)
    }
    return doc


async def save_forecast_latest(
    doc: Dict[str, Any],
    *,
    keep_future_only: bool = True,
    skip_if_empty: bool = True,
) -> Optional[str]:
    """
    디바이스별 문서를 '하나만' 유지. replace_one(upsert=True)로 전체 교체.
    - keep_future_only=True: 과거 날짜 삭제 후 저장(권장)
    - skip_if_empty=True: 보정 후 horizon이 0이면 저장 건너뜀
    반환: 저장된 문서 _id (또는 스킵 시 None)
    """
    coll = _coll_or_raise()

    if "device_id" not in doc:
        raise ValueError("doc['device_id'] is required")
    if "days" not in doc:
        raise ValueError("doc['days'] is required")

    # 과거 제거 및 메타 보정
    if keep_future_only:
        _prune_future_only(doc)

    # 비어 있으면 스킵
    if skip_if_empty and not doc.get("days"):
        logger.info(f"[Mongo] skip save: device_id={doc['device_id']} (empty future horizon)")
        return None

    # 시각 필드 보정
    doc["generated_at"] = _to_utc(doc.get("generated_at"))
    doc["updated_at"] = _now_utc()

    # 전체 덮어쓰기(upsert)
    res = await coll.replace_one({"device_id": doc["device_id"]}, doc, upsert=True)

    # upserted_id 없으면 기존 문서 교체
    if res.upserted_id:
        return str(res.upserted_id)

    # _id 조회 (필요 시)
    cur = await coll.find_one({"device_id": doc["device_id"]}, projection={"_id": 1})
    return str(cur["_id"]) if cur else None
