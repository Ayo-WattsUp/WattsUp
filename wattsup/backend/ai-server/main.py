"""
WattsUp AI Server - FastAPI + MCP 서버
"""
import asyncio
import logging
from contextlib import asynccontextmanager
from typing import List, Dict, Any
import time
from datetime import datetime

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi_mcp import FastApiMCP
from pydantic import BaseModel

from app.core.config import settings
# from app.schemas import (
#     RecommendationRunRequest, RecommendationResponse, ProductRecommendation,
#     RealTimeData, ModelInferenceResult,
#     UserMetadataRequest, UserMetadataResponse, UserMetadata
# )
from app.adapters.mcp_tools import mcp_tools
from app.adapters.ml_model import power_model, recommendation_model
from app.adapters.realtime_processor import realtime_processor, data_collector
from app.databases.database import get_db, db_manager
from app.adapters.user_metadata_router import router as user_metadata_router
from app.adapters.user_metadata_scheduler import user_metadata_scheduler

from app.schemas.common import RealTimeData
from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse

from app.workers.daily_pipeline import daily_pipeline as daily_pipeline_worker
from app.databases.database_mongo import init_mongo, close_mongo

# 로깅 설정
logging.basicConfig(level=getattr(logging, settings.log_level.upper()))
logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 생명주기 관리"""
    # 시작 시 실행
    logger.info("WattsUp AI Server 시작")
    # mongo db 연결
    await init_mongo()
    
    # 모델 로드
    if not power_model.load_model():
        logger.warning("모델 로드 실패, 더미 모델 생성")
        power_model.create_dummy_model()
    
    if not recommendation_model.load_model():
        logger.warning("추천 모델 로드 실패")
    
    # 실시간 처리 시작
    realtime_processor.start()
    
    # 사용자 메타데이터 스케줄러 시작
    await user_metadata_scheduler.start()
    
    # 시뮬레이션 데이터 수집 시작 (개발용)
    test_users = ["user_001", "user_002", "user_003"]
    data_collector.start_simulation(test_users)
    
    await daily_pipeline_worker.start()
    yield
    
    # 종료 시 실행
    logger.info("WattsUp AI Server 종료")
    await user_metadata_scheduler.stop()
    data_collector.stop_simulation()
    realtime_processor.stop()
    await daily_pipeline_worker.stop()
    await close_mongo()

# FastAPI 앱 생성
app = FastAPI(
    title=settings.app_name,
    version=settings.mcp_server_version,
    description="WattsUp AI Server - 전력 사용량 예측 및 제품 추천 서비스",
    lifespan=lifespan
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MCP 서버 등록 
mcp_server = FastApiMCP(app)
mcp_server.add_tools(mcp_tools.server)

# 사용자 메타데이터 라우터 등록
app.include_router(user_metadata_router)

# API 엔드포인트들

@app.get("/")
async def root():
    """루트 엔드포인트"""
    return {
        "message": "WattsUp AI Server",
        "version": settings.mcp_server_version,
        "status": "running",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    """헬스 체크"""
    processing_status = realtime_processor.get_processing_status()
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "processing": processing_status,
        "model_loaded": power_model.is_loaded
    }

@app.post("/realtime-data")
async def receive_realtime_data(data: RealTimeData):
    """실시간 데이터 수신"""
    try:
        realtime_processor.add_data(data)
        return {"status": "success", "message": "데이터 수신 완료"}
    except Exception as e:
        logger.error(f"실시간 데이터 수신 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/user/{user_id}/stats")
async def get_user_stats(user_id: str):
    """사용자 통계 조회"""
    stats = realtime_processor.get_user_stats(user_id)
    if not stats:
        raise HTTPException(status_code=404, detail="사용자 통계를 찾을 수 없습니다")
    return stats



@app.post("/api/v1/recommendations/run", response_model=MCPRecommendationResponse)
async def run_recommendations(request: MCPRecommendationRequest):
    """추천 생성 실행 - MCP 서버 트리거"""
    try:
        logger.info(f"추천 생성 실행 요청: 사용자 {request.userId}, 디바이스 {request.deviceId}")
        
        # MCP agent를 통한 추천 프로세스 실행
        recommendation_result = await _execute_mcp_recommendation_pipeline(request)
        
        return recommendation_result
            
    except Exception as e:
        logger.error(f"추천 생성 실행 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=f"추천 생성 중 오류 발생: {str(e)}")

async def _execute_mcp_recommendation_pipeline(request: MCPRecommendationRequest) -> MCPRecommendationResponse:
    """MCP 추천 파이프라인 실행"""
    try:
        # MCP agent가 사용할 tool들을 통해 추천 프로세스 실행
        # 1. MongoDB에서 사용자 기기 정보 조회
        user_device_info_result = await mcp_tools._get_user_device_info_mongo({
            "user_id": request.userId,
            "device_id": request.deviceId
        })
        user_device_info = {"user_id": request.userId, "device_id": request.deviceId}
        
        # 2. MySQL에서 products 데이터 조회
        products_data_result = await mcp_tools._get_products_from_mysql({"limit": 100})
        # 실제 데이터베이스에서 products 데이터 조회
        products_data = db_manager.get_all_products(100)
        
        # 3. Redis에 products 데이터 저장
        await mcp_tools._store_products_to_redis({"products_data": products_data})
        
        # 4. 벡터 유사도 검색으로 유사 기기 3개 추출
        similar_devices_result = await mcp_tools._find_similar_devices_vector({
            "user_device_info": user_device_info,
            "limit": 3
        })
        # Redis에서 실제 유사 기기 데이터 가져오기
        import json
        redis_client = db_manager.redis
        if redis_client:
            products_json = redis_client.get("products:all")
            if products_json:
                products_data = json.loads(products_json)
                similar_devices = products_data[:3]  # 처음 3개를 유사 기기로 사용
            else:
                similar_devices = []
        else:
            similar_devices = []
        
        # 5. 추론 모델 실행 및 결과 캐싱
        inference_results_result = await mcp_tools._run_inference_models({
            "similar_devices": similar_devices
        })
        # Redis에서 캐시된 추론 결과 가져오기
        inference_results = []
        if redis_client and similar_devices:
            for device in similar_devices:
                cache_key = f"inference_result:{device.get('product_id', 'unknown')}"
                cached_data = redis_client.get(cache_key)
                if cached_data:
                    inference_results.append(json.loads(cached_data))
        
        # 6. MCP agent가 최적 기기 선택
        best_recommendation_result = await mcp_tools._select_best_recommendation({
            "similar_devices": similar_devices,
            "inference_results": inference_results,
            "user_device_info": user_device_info
        })
        
        # 실제 데이터를 기반으로 최적 기기 선택
        if inference_results:
            # 절감 효과가 가장 높은 기기 선택
            best_result = max(inference_results, key=lambda x: x.get('savings_percent', 0))
            best_recommendation = {
                "product_id": best_result.get('product_id', 323),
                "score": best_result.get('savings_percent', 15) / 100,
                "rationale": f"전력 효율 {best_result.get('savings_percent', 15)}% 절감 효과"
            }
        else:
            # 기본값
            best_recommendation = {
                "product_id": 323,
                "score": 0.92,
                "rationale": "전력 효율 15% 절감 효과"
            }
        
        return MCPRecommendationResponse(
            productId=best_recommendation["product_id"],
            score=best_recommendation["score"],
            rationale=best_recommendation["rationale"]
        )
        
    except Exception as e:
        logger.error(f"MCP 추천 파이프라인 실행 오류: {str(e)}")
        raise e


# 사용자 메타데이터 관련 엔드포인트들

@app.get("/user-metadata/scheduler/status")
async def get_scheduler_status():
    """사용자 메타데이터 스케줄러 상태 조회"""
    try:
        status = user_metadata_scheduler.get_scheduler_status()
        return {
            "status": "success",
            "message": "스케줄러 상태 조회 성공",
            "scheduler_status": status,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"스케줄러 상태 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/user-metadata/scheduler/force-update")
async def force_update_user_metadata():
    """사용자 메타데이터 강제 업데이트"""
    try:
        logger.info("사용자 메타데이터 강제 업데이트 요청")
        await user_metadata_scheduler.force_update_now()
        return {
            "status": "success",
            "message": "사용자 메타데이터 강제 업데이트 완료",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"사용자 메타데이터 강제 업데이트 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/user-metadata/cache/stats")
async def get_user_metadata_cache_stats():
    """사용자 메타데이터 캐시 통계 조회"""
    try:
        from app.adapters.user_metadata_cache import user_metadata_cache
        stats = user_metadata_cache.get_cache_stats()
        return {
            "status": "success",
            "message": "캐시 통계 조회 성공",
            "cache_stats": stats,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error(f"캐시 통계 조회 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
        
@app.get("/pipeline/status")
async def get_pipeline_status():
    from app.workers import daily_pipeline
    return daily_pipeline.get_status()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )