"""
사용자 메타데이터 라우터
외부 API에서 사용자 메타데이터를 가져와서 캐싱
"""
import logging
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from app.schemas.metadata import (
    UserMetadataRequest, UserMetadataResponse, UserMetadata, 
    ApplianceInfo
)
import app.adapters.user_metadata_cache as user_metadata_cache
import app.adapters.external_api_client as external_api_client

logger = logging.getLogger(__name__)

# 라우터 생성
router = APIRouter(prefix="/user-metadata", tags=["user-metadata"])

@router.get("/{house_id}", response_model=UserMetadataResponse)
async def get_user_metadata_from_external_api(
    house_id: str,
    background_tasks: BackgroundTasks
):
    """
    외부 API에서 사용자 메타데이터를 가져와서 캐싱
    먼저 캐시에서 조회하고, 없으면 외부 API에서 가져옴
    """
    try:
        logger.info(f"사용자 메타데이터 조회 요청: {house_id}")
        
        # 1. 먼저 캐시에서 조회
        cached_metadata = user_metadata_cache.get_user_metadata(house_id)
        if cached_metadata:
            logger.info(f"캐시에서 사용자 메타데이터 조회: {house_id}")
            return UserMetadataResponse(
                status="success",
                message="사용자 메타데이터 조회 성공 (캐시)",
                data=cached_metadata,
                cached=True,
                timestamp=datetime.now()
            )
        
        # 2. 캐시에 없으면 외부 API에서 조회
        logger.info(f"외부 API에서 사용자 메타데이터 조회: {house_id}")
        external_metadata = await external_api_client.get_user_metadata(house_id)
        
        if not external_metadata:
            raise HTTPException(
                status_code=404, 
                detail=f"외부 API에서 사용자 메타데이터를 찾을 수 없습니다: {house_id}"
            )
        
        # 3. 외부 API에서 가져온 데이터를 캐시에 저장
        user_metadata_cache.set_user_metadata(house_id, external_metadata)
        
        # 4. 백그라운드에서 캐시 정리 작업 추가
        background_tasks.add_task(_cleanup_expired_cache)
        
        # 5. 응답 생성
        response = UserMetadataResponse(
            status="success",
            message="사용자 메타데이터 조회 성공 (외부 API)",
            data=external_metadata,
            cached=False,
            timestamp=datetime.now()
        )
        
        logger.info(f"사용자 메타데이터 조회 완료: {house_id}")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"사용자 메타데이터 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/cache/{house_id}", response_model=UserMetadataResponse)
async def get_user_metadata_from_cache(house_id: str):
    """
    캐시에서만 사용자 메타데이터 조회
    외부 API 호출 없이 캐시에서만 조회합니다
    """
    try:
        logger.info(f"캐시에서 사용자 메타데이터 조회: {house_id}")
        
        # 캐시에서 데이터 조회
        metadata = user_metadata_cache.get_user_metadata(house_id)
        
        if not metadata:
            raise HTTPException(
                status_code=404, 
                detail=f"캐시에서 사용자 메타데이터를 찾을 수 없습니다: {house_id}"
            )
        
        # 응답 생성
        response = UserMetadataResponse(
            status="success",
            message="사용자 메타데이터 조회 성공 (캐시만)",
            data=metadata,
            cached=True,
            timestamp=datetime.now()
        )
        
        logger.info(f"사용자 메타데이터 조회 완료: {house_id}")
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"사용자 메타데이터 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{house_id}")
async def delete_user_metadata(house_id: str):
    """
    사용자 메타데이터 삭제
    캐시에서 데이터를 삭제합니다
    """
    try:
        logger.info(f"사용자 메타데이터 삭제: {house_id}")
        
        # 캐시에서 데이터 삭제
        cache_key = f"user_metadata:{house_id}"
        
        if user_metadata_cache.redis_client:
            # Redis에서 삭제
            deleted = user_metadata_cache.redis_client.delete(cache_key)
        else:
            # 메모리 캐시에서 삭제
            deleted = 1 if house_id in user_metadata_cache.memory_cache else 0
            if house_id in user_metadata_cache.memory_cache:
                del user_metadata_cache.memory_cache[house_id]
        
        if not deleted:
            raise HTTPException(
                status_code=404, 
                detail=f"삭제할 사용자 메타데이터를 찾을 수 없습니다: {house_id}"
            )
        
        logger.info(f"사용자 메타데이터 삭제 완료: {house_id}")
        return {
            "status": "success",
            "message": f"사용자 메타데이터가 삭제되었습니다: {house_id}",
            "timestamp": datetime.now()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"사용자 메타데이터 삭제 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/external/health")
async def check_external_api_health():
    """
    외부 API 헬스 체크
    외부 사용자 메타데이터 API의 상태를 확인합니다
    """
    try:
        is_healthy = await external_api_client.health_check()
        return {
            "status": "success" if is_healthy else "error",
            "message": "외부 API 헬스 체크 완료",
            "external_api_healthy": is_healthy,
            "timestamp": datetime.now()
        }
    except Exception as e:
        logger.error(f"외부 API 헬스 체크 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/external/all")
async def get_all_users_metadata_from_external():
    """
    비즈니스 서버에서 모든 사용자 메타데이터 조회
    비즈니스 서버에서 모든 사용자의 메타데이터와 날씨 데이터를 한 번에 가져와서 캐시에 저장
    """
    try:
        logger.info("비즈니스 서버에서 모든 사용자 메타데이터 조회")
        
        # 비즈니스 서버에서 모든 사용자 메타데이터와 날씨 데이터를 한 번에 조회
        all_metadata = await external_api_client.get_all_users_with_weather()
        
        if not all_metadata:
            raise HTTPException(
                status_code=404, 
                detail="비즈니스 서버에서 사용자 메타데이터를 찾을 수 없습니다"
            )
        
        # 각 사용자 메타데이터를 캐시에 저장
        cached_count = 0
        for metadata in all_metadata:
            if user_metadata_cache.set_user_metadata(metadata.houseId, metadata):
                cached_count += 1
        
        return {
            "status": "success",
            "message": f"비즈니스 서버에서 {len(all_metadata)}명의 사용자 메타데이터 조회 및 캐싱 완료",
            "total_users": len(all_metadata),
            "cached_users": cached_count,
            "timestamp": datetime.now()
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"모든 사용자 메타데이터 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/cache/stats")
async def get_cache_stats():
    """
    캐시 통계 조회
    현재 캐시된 사용자 수와 상태를 조회합니다
    """
    try:
        stats = user_metadata_cache.get_cache_stats()
        return {
            "status": "success",
            "message": "캐시 통계 조회 성공",
            "stats": stats,
            "timestamp": datetime.now()
        }
    except Exception as e:
        logger.error(f"캐시 통계 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/cache/cleanup")
async def cleanup_expired_cache():
    """
    만료된 캐시 정리
    수동으로 만료된 캐시를 정리합니다
    """
    try:
        cleared_count = user_metadata_cache.clear_expired_cache()
        return {
            "status": "success",
            "message": f"만료된 캐시 {cleared_count}개가 정리되었습니다",
            "cleared_count": cleared_count,
            "timestamp": datetime.now()
        }
    except Exception as e:
        logger.error(f"캐시 정리 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

async def _cleanup_expired_cache():
    """백그라운드에서 만료된 캐시 정리"""
    try:
        cleared_count = user_metadata_cache.clear_expired_cache()
        logger.info(f"백그라운드 캐시 정리 완료: {cleared_count}개")
    except Exception as e:
        logger.error(f"백그라운드 캐시 정리 오류: {str(e)}")

# 가전기기 관련 유틸리티 함수들
def validate_house_type(house_type: str) -> bool:
    """houseType 유효성 검사"""
    valid_types = ["ONE", "TWO_THREE", "FOUR_PLUS"]
    return house_type in valid_types

def get_house_type_category(house_type: str) -> int:
    """
    houseType을 숫자로 변환
    1인가구: 0, 2~3인가구: 1, 4인 이상 가구: 2
    """
    mapping = {
        "ONE": 0,
        "TWO_THREE": 1,
        "FOUR_PLUS": 2
    }
    return mapping.get(house_type, -1)

def get_house_type_from_category(category: int) -> str:
    """
    숫자를 houseType으로 변환
    """
    mapping = {
        0: "ONE",
        1: "TWO_THREE", 
        2: "FOUR_PLUS"
    }
    return mapping.get(category, "UNKNOWN")
