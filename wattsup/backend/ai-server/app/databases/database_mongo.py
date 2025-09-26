# app/databases/database_mongo.py
from __future__ import annotations
import logging
from typing import Any, Dict, List, Optional
from datetime import datetime, timezone

from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from pymongo import UpdateOne

from app.core.config import settings

try:
    from motor.motor_asyncio import (
        AsyncIOMotorClient,
        AsyncIOMotorDatabase,
        AsyncIOMotorCollection,
    )
except Exception as e:
    raise RuntimeError(
        "MongoDB async 클라이언트(motor)가 필요합니다. "
        "requirements.txt에 motor를 추가하세요. ex) motor==3.5.1"
    ) from e

logger = logging.getLogger(__name__)

# ---------------------
# 전역 Mongo 핸들
# ---------------------
_mongo_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None

# ---------------------
# 컬렉션 이름
# ---------------------
MONGODB_FORECAST_COLL = "device_forecasts"          # 가구 단위 예측만 저장 (house-doc only)
MONGODB_RECOMMENDATION_COLL = "device_recommendations"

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

        # 인덱스 생성 시도 (권한 있는 경우에만)
        try:
            # a) device_forecasts: 가구 단위 문서 유니크 키
            await _ensure_index(
                _db[MONGODB_FORECAST_COLL],
                keys=[
                    ("userId", 1),
                    ("model.name", 1),
                    ("model.version", 1),
                    ("horizon_days", 1),
                    ("run_date", 1),
                ],
                name="uniq_house_key",
                unique=True,
            )

            # b) device_recommendations: (_key) 유니크
            await _ensure_index(
                _db[MONGODB_RECOMMENDATION_COLL],
                keys=[("_key", 1)],
                name="uniq_device_product_key",   # 과거 자동명 _key_1와 충돌 방지
                unique=True,
            )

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
        _mongo_client, _db = None, None

    except OperationFailure as e:
        if "Authentication failed" in str(e):
            logger.error(f"MongoDB 인증 실패: {e}")
            logger.warning("MongoDB 인증 정보를 확인하세요. MONGO_URI 환경변수를 확인하세요.")
        else:
            logger.error(f"MongoDB 연결 실패: {e}")
        _mongo_client, _db = None, None

    except Exception as e:
        logger.error(f"MongoDB 초기화 중 예상치 못한 오류: {e}")
        _mongo_client, _db = None, None


async def close_mongo() -> None:
    """애플리케이션 종료 시 Mongo 연결 종료"""
    global _mongo_client
    if _mongo_client is not None:
        _mongo_client.close()
        _mongo_client = None
        logger.info("MongoDB 연결 종료")

# ---------------------
# 컬렉션 핸들
# ---------------------
def _coll_forecast() -> Optional[AsyncIOMotorCollection]:
    if _db is None:
        logger.debug("MongoDB가 연결되지 않았습니다.")
        return None
    return _db[MONGODB_FORECAST_COLL]

def _coll_reco() -> Optional[AsyncIOMotorCollection]:
    if _db is None:
        logger.debug("MongoDB가 연결되지 않았습니다.")
        return None
    return _db[MONGODB_RECOMMENDATION_COLL]

def is_mongo_connected() -> bool:
    """MongoDB 연결 상태 확인"""
    return (_mongo_client is not None) and (_db is not None)

# ---------------------
# 유틸
# ---------------------
def _utc_iso_now() -> str:
    return datetime.now(timezone.utc).isoformat()

def _validate_house_doc(doc: Dict[str, Any]) -> None:
    """
    가구 단위 문서 최소 스키마 검증
    필수: userId, model{name,version,prediction_length?,internal_chunk?}, horizon_days, run_date, devices(list)
    devices[*]: device_id, name, start_date, end_date, days(dict)
    """
    required_top = ["userId", "model", "horizon_days", "run_date", "devices"]
    for k in required_top:
        if k not in doc:
            raise ValueError(f"house forecast doc에 '{k}'가 필요합니다.")
    if not isinstance(doc["devices"], list):
        raise ValueError("'devices'는 리스트여야 합니다.")

    m = doc["model"]
    if not isinstance(m, dict) or "name" not in m or "version" not in m:
        raise ValueError("'model'에는 'name'과 'version'이 필요합니다.")

    # 선택적이지만 권장: 각 디바이스 엔트리 기본 필드 확인
    for idx, d in enumerate(doc["devices"]):
        for dk in ("device_id", "name", "start_date", "end_date", "days"):
            if dk not in d:
                raise ValueError(f"devices[{idx}].{dk} 누락")

def _house_unique_filter(doc: Dict[str, Any]) -> Dict[str, Any]:
    try:
        return {
            "userId": doc["userId"],
            "model.name": doc["model"]["name"],
            "model.version": doc["model"]["version"],
            "horizon_days": doc["horizon_days"],
            "run_date": doc["run_date"],
        }
    except KeyError as e:
        raise ValueError(f"house forecast doc에 누락된 필드가 있습니다: {e}")

# ---------------------
# 저장 로직 (가구 단위 전용)
# ---------------------
async def upsert_house_forecast(doc: Dict[str, Any]) -> Optional[str]:
    """
    device_forecasts 컬렉션에 '가구 단위 문서'를 고유키 기준으로 통째로 교체(upsert)
    고유키: (userId, model.name, model.version, horizon_days, run_date)
    """
    coll = _coll_forecast()
    if coll is None:
        logger.warning("MongoDB가 연결되지 않아 house forecast를 저장할 수 없습니다.")
        return None

    _validate_house_doc(doc)

    if "generated_at" not in doc or not doc["generated_at"]:
        doc["generated_at"] = _utc_iso_now()

    filt = _house_unique_filter(doc)
    try:
        res = await coll.replace_one(filt, doc, upsert=True)
        uid = f"{doc['userId']}|{doc['model']['name']}|{doc['model']['version']}|{doc['horizon_days']}|{doc['run_date']}"
        if getattr(res, "upserted_id", None):
            logger.debug(f"[Mongo] inserted house_key={uid}")
        else:
            logger.debug(f"[Mongo] replaced house_key={uid}")
        return uid
    except Exception as e:
        logger.error(f"MongoDB 저장 실패(house): {e}")
        return None

async def save_many_forecasts(docs: List[Dict[str, Any]]) -> int:
    """
    배치 저장: 가구 단위 문서만 받는다.
    bulk_write(UpdateOne, upsert=True) 사용
    """
    coll = _coll_forecast()
    if coll is None:
        logger.warning("MongoDB가 연결되지 않아 forecasts를 저장할 수 없습니다.")
        return 0
    if not docs:
        return 0

    # 안전 차원에서 인덱스 재보장(권한 없으면 무시)
    try:
        await coll.create_index(
            [
                ("userId", 1),
                ("model.name", 1),
                ("model.version", 1),
                ("horizon_days", 1),
                ("run_date", 1),
            ],
            unique=True,
            name="uniq_house_key",
        )
    except Exception:
        pass

    ops: List[UpdateOne] = []
    valid = 0
    for doc in docs:
        try:
            _validate_house_doc(doc)
            if "generated_at" not in doc or not doc["generated_at"]:
                doc["generated_at"] = _utc_iso_now()
            filt = _house_unique_filter(doc)
            ops.append(UpdateOne(filt, {"$set": doc}, upsert=True))
            valid += 1
        except Exception as e:
            logger.exception(f"[Mongo] 문서 스킵(유효성 실패): {e}")

    if not ops:
        return 0

    try:
        res = await coll.bulk_write(ops, ordered=False)
        saved = int((res.upserted_count or 0) + (res.modified_count or 0))
        logger.info(f"[Mongo] saved {saved}/{valid} house forecasts")
        return saved
    except Exception as e:
        logger.exception(f"[Mongo] bulk_write 실패: {e}")
        return 0

# ---------------------
# 추천 저장 (기존)
# ---------------------
async def upsert_device_recommendation(doc: Dict[str, Any]) -> Optional[str]:
    """
    추천 제품의 예측 결과를 MongoDB에 저장 (device_recommendations)
    _key = device_id + '_' + product_id
    """
    device_id = doc.get("device_id")
    product_id = doc.get("product_id")
    if not device_id or not product_id:
        raise ValueError("device_id와 product_id가 필요합니다")

    # 복합 키 생성
    doc["_key"] = f"{device_id}_{product_id}"
    if "generated_at" not in doc:
        doc["generated_at"] = _utc_iso_now()

    coll = _coll_reco()
    if not coll:
        logger.warning("MongoDB 연결 없음 - 추천 결과 저장 스킵")
        return None

    try:
        res = await coll.replace_one({"_key": doc["_key"]}, doc, upsert=True)
        if getattr(res, "upserted_id", None):
            logger.info(f"[Mongo] 추천 저장: device={device_id}, product={product_id}")
        else:
            logger.info(f"[Mongo] 추천 업데이트: device={device_id}, product={product_id}")
        return doc["_key"]
    except Exception as e:
        logger.error(f"추천 저장 실패: {e}")
        return None


from bson.son import SON

async def _ensure_index(
    coll: AsyncIOMotorCollection,
    keys: List[tuple],
    *,
    name: str,
    unique: bool = False,
    partialFilterExpression: Optional[Dict[str, Any]] = None,
) -> None:
    """
    - 동일한 key 조합의 인덱스가 이미 있으면 옵션 비교 후:
      (1) 옵션이 호환되면 그대로 사용 (새로 만들지 않음)
      (2) 옵션이 다르면 기존 인덱스를 드롭하고 새로 생성
    - key 비교는 순서를 포함해 정확히 매칭
    """
    # 현재 인덱스들 조회
    desired_key_son = SON(keys)  # 순서 보존용
    existing_same_key = None
    async for idx in coll.list_indexes():
        idx_key = idx.get("key")
        if isinstance(idx_key, dict):
            # PyMongo는 OrderedDict(SON)로 줌 — 리스트 비교를 위해 items() 사용
            if list(idx_key.items()) == list(desired_key_son.items()):
                existing_same_key = idx
                break

    # 이미 동일 key 인덱스가 존재
    if existing_same_key:
        exist_name = existing_same_key.get("name")
        exist_unique = bool(existing_same_key.get("unique", False))
        exist_partial = existing_same_key.get("partialFilterExpression")

        # 옵션이 동일/호환하면 스킵
        if exist_unique == unique and exist_partial == partialFilterExpression:
            logger.info(f"Index already present and compatible: {coll.name}.{exist_name}")
            return

        # 옵션이 다르면 기존 인덱스 드롭 후 재생성
        try:
            await coll.drop_index(exist_name)
            logger.warning(
                f"Dropped incompatible index {coll.name}.{exist_name} "
                f"(will recreate as {name})"
            )
        except Exception as e:
            logger.error(f"Failed to drop index {coll.name}.{exist_name}: {e}")
            # 드롭 실패 시라도 아래 create_index가 다시 충돌나므로 그대로 raise
            raise

    # 원하는 스펙으로 생성
    try:
        await coll.create_index(
            keys,
            unique=unique,
            name=name,
            partialFilterExpression=partialFilterExpression,
        )
        logger.info(f"Created index: {coll.name}.{name}")
    except OperationFailure as e:
        # 동시성 등으로 다시 생길 수 있으니 한 번 더 관용적으로 처리
        if "already exists with a different name" in str(e):
            logger.warning(
                f"Index conflict when creating {coll.name}.{name}, will re-scan and ignore if compatible."
            )
            # 재검사해서 같은 키에 호환 옵션이면 무시
            recheck_ok = False
            async for idx in coll.list_indexes():
                idx_key = idx.get("key")
                if isinstance(idx_key, dict) and list(idx_key.items()) == list(desired_key_son.items()):
                    exist_unique = bool(idx.get("unique", False))
                    exist_partial = idx.get("partialFilterExpression")
                    if exist_unique == unique and exist_partial == partialFilterExpression:
                        recheck_ok = True
                        logger.info(f"Found compatible index after conflict: {coll.name}.{idx.get('name')}")
                        break
            if not recheck_ok:
                raise
        else:
            raise
