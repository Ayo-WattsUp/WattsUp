# app/databases/database_mongo.py
from __future__ import annotations
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError

from app.core.config import settings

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
    if _mongo_client is not None:
        return

    if not settings.mongo_uri:
        logger.warning("MONGO_URI가 설정되지 않았습니다. MongoDB 기능이 비활성화됩니다.")
        return

    dbname = settings.mongo_db_name 

    try:
        _mongo_client = AsyncIOMotorClient(
            settings.mongo_uri,
            serverSelectionTimeoutMS=5000,  # 5초 타임아웃
            maxPoolSize=10,
        )
        _db = _mongo_client[dbname]

        # 연결 테스트
        await _mongo_client.admin.command("ping")
        logger.info(f"MongoDB 연결 성공: {dbname}")

        # 인덱스 생성 시도 (권한이 있는 경우에만)
        try:
            await _db[MONGODB_FORECAST_COLL].create_index("device_id", unique=True)
            logger.info(f"MongoDB 인덱스 생성 완료: {MONGODB_FORECAST_COLL}")

            await _db[MONGODB_RECOMMENDATION_COLL].create_index("_key", unique=True)
            logger.info(f"MongoDB 인덱스 생성 완료: {MONGODB_RECOMMENDATION_COLL}")
            
        except OperationFailure as e:
            if "not authorized" in str(e) or "Unauthorized" in str(e):
                logger.warning(
                    "MongoDB 인덱스 생성 권한 없음. 인덱스 없이 계속 진행합니다. (에러: %s)", e
                )
            else:
                logger.error("MongoDB 인덱스 생성 실패: %s", e)
                raise

    except ServerSelectionTimeoutError as e:
        logger.error(f"MongoDB 서버에 연결할 수 없습니다: {e}")
        logger.warning("MongoDB 없이 서버를 시작합니다. 일부 기능이 제한됩니다.")
        _mongo_client = None
        _db = None

    except OperationFailure as e:
        if "Authentication failed" in str(e):
            logger.error(f"MongoDB 인증 실패: {e}")
            logger.warning("MongoDB 인증 정보를 확인하세요. MONGO_URI 환경변수를 확인하세요.")
        else:
            logger.error(f"MongoDB 연결 실패: {e}")
        _mongo_client = None
        _db = None

    except Exception as e:
        logger.error(f"MongoDB 초기화 중 예상치 못한 오류: {e}")
        _mongo_client = None
        _db = None


async def close_mongo() -> None:
    """애플리케이션 종료 시 Mongo 연결 종료"""
    global _mongo_client
    if _mongo_client is not None:
        _mongo_client.close()
        _mongo_client = None
        logger.info("MongoDB 연결 종료")


def _coll():
    # PyMongo/Motor Database 객체는 truthy 체크가 금지(예외)되므로 None 비교로만 판단
    if _db is None:
        logger.debug("MongoDB가 연결되지 않았습니다.")
        return None
    return _db[MONGODB_FORECAST_COLL]


def is_mongo_connected() -> bool:
    """MongoDB 연결 상태 확인"""
    return (_mongo_client is not None) and (_db is not None)

# ---------------------
# 저장 로직 (덮어쓰기)
# ---------------------
def _utc_iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def upsert_device_forecast(doc: Dict[str, Any]) -> Optional[str]:
    """
    단일 디바이스 예측 문서를 device_id 기준으로 통째로 교체(upsert).
    MongoDB가 연결되지 않은 경우 None 반환
    """
    coll = _coll()
    if coll is None:
        logger.warning("MongoDB가 연결되지 않아 forecast를 저장할 수 없습니다.")
        return None

    device_id = doc.get("device_id")
    if not device_id:
        raise ValueError("forecast doc에는 device_id가 필요합니다.")

    # 기본 필드 보정
    if "generated_at" not in doc or not doc["generated_at"]:
        doc["generated_at"] = _utc_iso_now()

    try:
        # 통째로 교체
        res = await coll.replace_one({"device_id": device_id}, doc, upsert=True)
        if getattr(res, "upserted_id", None):
            logger.debug(f"[Mongo] inserted device_id={device_id}")
        else:
            logger.debug(f"[Mongo] replaced device_id={device_id}")
        return device_id
    except Exception as e:
        logger.error(f"MongoDB 저장 실패: {e}")
        return None


async def save_many_forecasts(docs: List[Dict[str, Any]]) -> int:
    """
    여러 디바이스 예측 문서를 순차 upsert.
    MongoDB가 연결되지 않은 경우 0 반환
    """
    if not is_mongo_connected():
        logger.warning("MongoDB가 연결되지 않아 forecasts를 저장할 수 없습니다.")
        return 0

    saved = 0
    for d in docs or []:
        try:
            result = await upsert_device_forecast(d)
            if result is not None:
                saved += 1
        except Exception as e:
            logger.exception(
                f"[Mongo] save failed for device_id={d.get('device_id')}: {e}"
            )
    print(f"[Mongo] saved {saved} forecasts")
    return saved

MONGODB_RECOMMENDATION_COLL = settings.mongodb_recommendation_coll or "device_recommendations"

async def upsert_device_recommendation(doc: Dict[str, Any]) -> str:
    """
    추천 제품의 예측 결과를 MongoDB에 저장
    recommendations 컬렉션에 별도 저장
    """
    device_id = doc.get("device_id")
    product_id = doc.get("product_id")
    
    if not device_id or not product_id:
        raise ValueError("device_id와 product_id가 필요합니다")
    
    # 복합 키 생성 (device_id + product_id)
    doc["_key"] = f"{device_id}_{product_id}"
    
    if "generated_at" not in doc:
        doc["generated_at"] = _utc_iso_now()
    
    # recommendations 컬렉션에 저장
    coll = _db[MONGODB_RECOMMENDATION_COLL] if _db else None
    if not coll:
        logger.warning("MongoDB 연결 없음 - 추천 결과 저장 스킵")
        return None
    
    try:
        res = await coll.replace_one(
            {"_key": doc["_key"]}, 
            doc, 
            upsert=True
        )
        
        if res.upserted_id:
            logger.info(f"[Mongo] 추천 저장: device={device_id}, product={product_id}")
        else:
            logger.info(f"[Mongo] 추천 업데이트: device={device_id}, product={product_id}")
            
        return doc["_key"]
        
    except Exception as e:
        logger.error(f"추천 저장 실패: {e}")
        return None