# app/adapters/user_metadata_router.py
"""
사용자 메타데이터 라우터
외부 API에서 사용자 '가동여부(operations)' 메타데이터를 가져와서 캐싱
"""
import logging
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List

from fastapi import APIRouter, HTTPException, BackgroundTasks, Query

from app.schemas.metadata import (
    UserMetadataResponse,  # 요청/응답 모델은 기존 그대로 사용
)
import app.adapters.user_metadata_cache as user_metadata_cache
from app.adapters.external_api_client import BusinessAPIClient

logger = logging.getLogger(__name__)

# 라우터 생성
router = APIRouter(prefix="/user-metadata", tags=["user-metadata"])

# 외부 API 클라이언트 (일회성 생성)
_client = BusinessAPIClient()


def _default_day() -> str:
    """기본 조회 일자: 어제 (완결된 데이터 기준)"""
    return (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")


@router.get("/{house_id}", response_model=UserMetadataResponse)
async def get_user_metadata_from_external_api(
    house_id: str,
    background_tasks: BackgroundTasks,
    date: Optional[str] = Query(None, description="YYYY-MM-DD (기본: 어제)"),
):
    """
    캐시 조회 → 없으면 외부(operations/{date})에서 '전체 가구'를 받아 와서 해당 house만 캐싱 후 반환
    """
    try:
        logger.info(f"[user-metadata] 조회 요청: house_id={house_id}, date={date or '(default: yesterday)'}")

        # 1) 캐시 우선
        cached_metadata = user_metadata_cache.get_user_metadata(house_id)
        if cached_metadata:
            logger.info(f"[user-metadata] 캐시 hit: {house_id}")
            return UserMetadataResponse(
                status="success",
                message="사용자 메타데이터 조회 성공 (캐시)",
                data=cached_metadata,
                cached=True,
                timestamp=datetime.now(),
            )

        # 2) 외부에서 (전체 가구 ops) 가져와서 해당 집만 추출
        day = date or _default_day()
        logger.info(f"[user-metadata] 외부 API(operations/{day}) 호출")
        ops: List[Dict[str, Any]] = await _client.fetch_all_users_operations(day)

        # 해당 house만 찾기
        md = next((x for x in (ops or []) if str(x.get("houseId")) == str(house_id)), None)
        if not md:
            raise HTTPException(
                status_code=404,
                detail=f"외부 API에서 house_id={house_id} 메타데이터를 찾을 수 없습니다 (day={day})",
            )

        # 3) 캐시에 저장
        user_metadata_cache.set_user_metadata(house_id, md)

        # 4) 백그라운드 캐시 정리
        background_tasks.add_task(_cleanup_expired_cache)

        # 5) 응답
        return UserMetadataResponse(
            status="success",
            message=f"사용자 메타데이터 조회 성공 (외부 API, day={day})",
            data=md,
            cached=False,
            timestamp=datetime.now(),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[user-metadata] 조회 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/cache/{house_id}", response_model=UserMetadataResponse)
async def get_user_metadata_from_cache(house_id: str):
    """
    캐시에서만 사용자 메타데이터 조회 (외부 호출 없음)
    """
    try:
        logger.info(f"[user-metadata] 캐시 조회: {house_id}")
        metadata = user_metadata_cache.get_user_metadata(house_id)
        if not metadata:
            raise HTTPException(status_code=404, detail=f"캐시에 없음: {house_id}")
        return UserMetadataResponse(
            status="success",
            message="사용자 메타데이터 조회 성공 (캐시만)",
            data=metadata,
            cached=True,
            timestamp=datetime.now(),
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[user-metadata] 캐시 조회 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{house_id}")
async def delete_user_metadata(house_id: str):
    """
    캐시에서 사용자 메타데이터 삭제
    """
    try:
        logger.info(f"[user-metadata] 캐시 삭제: {house_id}")
        cache_key = f"user_metadata:{house_id}"

        if user_metadata_cache.redis_client:
            deleted = user_metadata_cache.redis_client.delete(cache_key)
        else:
            deleted = 1 if house_id in user_metadata_cache.memory_cache else 0
            if house_id in user_metadata_cache.memory_cache:
                del user_metadata_cache.memory_cache[house_id]

        if not deleted:
            raise HTTPException(status_code=404, detail=f"삭제 대상 없음: {house_id}")

        return {
            "status": "success",
            "message": f"사용자 메타데이터 삭제 완료: {house_id}",
            "timestamp": datetime.now(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[user-metadata] 삭제 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/external/health")
async def check_external_api_health():
    """
    외부 API 헬스 체크 (/health)
    """
    try:
        ok = await _client.health_check()
        return {
            "status": "success" if ok else "error",
            "message": "외부 API 헬스 체크 완료",
            "external_api_healthy": ok,
            "timestamp": datetime.now(),
        }
    except Exception as e:
        logger.error(f"[user-metadata] 헬스 체크 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/external/all")
async def get_all_users_metadata_from_external(
    date: Optional[str] = Query(None, description="YYYY-MM-DD (기본: 어제)")
):
    """
    지정 날짜의 전체 가구 'operations'를 외부에서 조회해 캐시에 벌크 저장
    """
    try:
        day = date or _default_day()
        logger.info(f"[user-metadata] 전체 메타데이터 벌크 조회 day={day}")

        ops: List[Dict[str, Any]] = await _client.fetch_all_users_operations(day)
        if not ops:
            raise HTTPException(status_code=404, detail=f"외부 API에서 데이터를 찾지 못함 (day={day})")

        cached = 0
        for md in ops:
            hid = md.get("houseId")
            if hid and user_metadata_cache.set_user_metadata(hid, md):
                cached += 1

        return {
            "status": "success",
            "message": f"전체 메타데이터 조회/캐싱 완료 (day={day})",
            "total_users": len(ops),
            "cached_users": cached,
            "timestamp": datetime.now(),
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[user-metadata] 전체 조회 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/cache/stats")
async def get_cache_stats():
    """
    캐시 통계 조회
    """
    try:
        stats = user_metadata_cache.get_cache_stats()
        return {
            "status": "success",
            "message": "캐시 통계 조회 성공",
            "stats": stats,
            "timestamp": datetime.now(),
        }
    except Exception as e:
        logger.error(f"[user-metadata] 캐시 통계 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/cache/cleanup")
async def cleanup_expired_cache():
    """
    만료된 캐시 정리(수동)
    """
    try:
        cleared_count = user_metadata_cache.clear_expired_cache()
        return {
            "status": "success",
            "message": f"만료 캐시 {cleared_count}개 정리",
            "cleared_count": cleared_count,
            "timestamp": datetime.now(),
        }
    except Exception as e:
        logger.error(f"[user-metadata] 캐시 정리 오류: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def _cleanup_expired_cache():
    """백그라운드 만료 캐시 정리"""
    try:
        cleared_count = user_metadata_cache.clear_expired_cache()
        logger.info(f"[user-metadata] 백그라운드 캐시 정리 완료: {cleared_count}개")
    except Exception as e:
        logger.error(f"[user-metadata] 백그라운드 캐시 정리 오류: {e}")


# 유틸 (기존 함수 유지)
def validate_house_type(house_type: str) -> bool:
    """houseType 유효성 검사"""
    return house_type in {"ONE", "TWO_THREE", "FOUR_PLUS"}


def get_house_type_category(house_type: str) -> int:
    """houseType → 카테고리 번호"""
    mapping = {"ONE": 0, "TWO_THREE": 1, "FOUR_PLUS": 2}
    return mapping.get(house_type, -1)


def get_house_type_from_category(category: int) -> str:
    """카테고리 번호 → houseType"""
    mapping = {0: "ONE", 1: "TWO_THREE", 2: "FOUR_PLUS"}
    return mapping.get(category, "UNKNOWN")
