# database_mongo.py
from __future__ import annotations
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

from app.core.config import settings

# motor (async) 사용 — requirements에 'motor' 추가 필요 (예: motor==3.5.1)
try:
    from motor.motor_asyncio import AsyncIOMotorClient
except Exception as e:
    raise RuntimeError(
        "MongoDB async 클라이언트(motor)가 필요합니다. "
        "requirements.txt에 motor를 추가하세요. ex) motor==3.5.1"
    ) from e

logger = logging.getLogger(__name__)

# 전역 Mongo 핸들
_mongo_client: Optional[AsyncIOMotorClient] = None
_db = None

MONGODB_FORECAST_DB = settings.mongo_db_name or "wattsup"
MONGODB_FORECAST_COLL = settings.mongodb_forecast_coll or "device_forecasts"
# ---------------------
# 연결 수명주기
# ---------------------
async def init_mongo() -> None:
    """애플리케이션 시작 시 Mongo 연결 및 인덱스 보장"""
    global _mongo_client, _db
    if _mongo_client:
        return

    if not settings.mongo_uri:
        raise RuntimeError("MONGO_URI 환경변수가 필요합니다")

    dbname = settings.mongo_db_name or "wattsup"
    _mongo_client = AsyncIOMotorClient(settings.mongo_uri)
    _db = _mongo_client[dbname]

    # device_id unique 인덱스 (한 기기당 한 문서)
    await _db[MONGODB_FORECAST_COLL].create_index("device_id", unique=True)
    logger.info(f"Mongo 연결 완료: db={dbname}, coll={MONGODB_FORECAST_COLL}")

async def close_mongo() -> None:
    """애플리케이션 종료 시 Mongo 연결 종료"""
    global _mongo_client
    if _mongo_client:
        _mongo_client.close()
        _mongo_client = None
        logger.info("Mongo 연결 종료")

def _coll():
    if not _db:
        raise RuntimeError("Mongo가 초기화되지 않았습니다. init_mongo()가 먼저 호출되어야 합니다.")
    return _db[MONGODB_FORECAST_COLL]

# ---------------------
# 저장 로직 (덮어쓰기)
# ---------------------
def _utc_iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()

async def upsert_device_forecast(doc: Dict[str, Any]) -> str:
    """
    단일 디바이스 예측 문서를 device_id 기준으로 통째로 교체(upsert).
    - 기존 문서는 완전히 덮어씌워짐 (지난 날짜 예측값은 자동으로 사라짐)
    - 조회 불필요: replace_one + upsert=True
    """
    device_id = doc.get("device_id")
    if not device_id:
        raise ValueError("forecast doc에는 device_id가 필요합니다.")

    # 기본 필드 보정
    if "generated_at" not in doc or not doc["generated_at"]:
        doc["generated_at"] = _utc_iso_now()

    # 통째로 교체
    res = await _coll().replace_one({"device_id": device_id}, doc, upsert=True)
    if res.upserted_id:
        logger.debug(f"[Mongo] inserted device_id={device_id}")
    else:
        logger.debug(f"[Mongo] replaced device_id={device_id}")
    return device_id

async def save_many_forecasts(docs: List[Dict[str, Any]]) -> int:
    """
    여러 디바이스 예측 문서를 순차 upsert.
    실패해도 다음 문서는 계속 시도.
    """
    saved = 0
    for d in docs or []:
        try:
            await upsert_device_forecast(d)
            saved += 1
        except Exception as e:
            logger.exception(f"[Mongo] save failed for device_id={d.get('device_id')}: {e}")
    return saved
