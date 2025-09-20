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
# from app.adapters.mcp_tools import mcp_tools
from app.adapters.ml_model import power_model, recommendation_model
from app.adapters.realtime_processor import realtime_processor, data_collector
from app.databases.database import get_db, db_manager
from app.adapters.user_metadata_router import router as user_metadata_router
from app.adapters.user_metadata_scheduler import user_metadata_scheduler

from app.schemas.common import RealTimeData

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

# MCP 서버 등록 (임시 비활성화)
# mcp_server = FastApiMCP(app)
# mcp_server.add_tools(mcp_tools.server)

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

# @app.post("/recommend", response_model=RecommendationResponse)
# async def trigger_recommendation(
#     request: RecommendationRequest,
#     background_tasks: BackgroundTasks
# ):
#     """제품 추천 트리거"""
#     start_time = time.time()
#     
#     try:
#         logger.info(f"제품 추천 요청: 사용자 {request.user_id}")
#         
#         # MCP tools를 사용한 추천 프로세스 실행
#         recommendations = await _execute_recommendation_pipeline(request)
#         
#         processing_time = time.time() - start_time
#         
#         # 백그라운드에서 결과 저장
#         background_tasks.add_task(
#             _save_recommendation_background,
#             request.user_id,
#             recommendations,
#             processing_time
#         )
#         
#         return RecommendationResponse(
#             user_id=request.user_id,
#             recommendations=recommendations,
#             generated_at=datetime.now(),
#             processing_time=processing_time
#         )
#         
#     except Exception as e:
#         logger.error(f"추천 처리 오류: {str(e)}")
#         raise HTTPException(status_code=500, detail=str(e))

# async def _execute_recommendation_pipeline(request: RecommendationRequest) -> List[ProductRecommendation]:
#     """추천 파이프라인 실행"""
#     user_id = request.user_id
#     
#     # 1. 사용자 정보 조회
#     user_info = db_manager.get_user_info(user_id)
#     if not user_info:
#         raise HTTPException(status_code=404, detail="사용자 정보를 찾을 수 없습니다")
#     
#     # 2. 사용자 선호도 조회
#     preferences = db_manager.get_user_preferences(user_id)
#     
#     # 3. 피쳐 중요도 조회
#     feature_importance = db_manager.get_feature_importance(user_id)
#     
#     # 4. 제품 필터링
#     all_products = db_manager.get_product_info()
#     filtered_products = recommendation_model.filter_products(
#         user_id, user_info, preferences, all_products, 5
#     )
#     
#     # 5. 모델 추론
#     recommendations = []
#     for product in filtered_products:
#         # 예측을 위한 피쳐 생성
#         features = {
#             'active_power': product.get('power_consumption', 0),
#             'voltage': 220.0,
#             'current': product.get('power_consumption', 0) / 220.0,
#             'power_factor': 0.9,
#             'hour': datetime.now().hour,
#             'day_of_week': datetime.now().weekday(),
#             'month': datetime.now().month,
#             'temperature': 20.0,
#             'humidity': 50.0
#         }
#         
#         predicted_power, predicted_efficiency, _ = power_model.predict(features)
#         
#         recommendation = ProductRecommendation(
#             product_id=product['product_id'],
#             product_name=product['name'],
#             category=product['category'],
#             brand=product['brand'],
#             predicted_power_consumption=predicted_power,
#             predicted_energy_efficiency=predicted_efficiency,
#             recommendation_score=product.get('recommendation_score', 0.0),
#             reasoning=f"사용자 선호도와 에너지 효율성을 고려한 추천"
#         )
#         recommendations.append(recommendation)
#     
#     return recommendations

# async def _save_recommendation_background(user_id: str, recommendations: List[ProductRecommendation], processing_time: float):
#     """백그라운드에서 추천 결과 저장"""
#     try:
#         recommendations_data = [rec.dict() for rec in recommendations]
#         db_manager.save_recommendation_result(user_id, recommendations_data, processing_time)
#         logger.info(f"추천 결과 저장 완료: 사용자 {user_id}")
#     except Exception as e:
#         logger.error(f"추천 결과 저장 실패: {str(e)}")

# @app.get("/processing/status")
# async def get_processing_status():
#     """실시간 처리 상태 조회"""
#     return realtime_processor.get_processing_status()

# @app.post("/processing/start")
# async def start_processing():
#     """실시간 처리 시작"""
#     realtime_processor.start()
#     return {"status": "success", "message": "실시간 처리 시작"}

# @app.post("/processing/stop")
# async def stop_processing():
#     """실시간 처리 중지"""
#     realtime_processor.stop()
#     return {"status": "success", "message": "실시간 처리 중지"}

# @app.get("/model/info")
# async def get_model_info():
#     """모델 정보 조회"""
#     return {
#         "power_model_loaded": power_model.is_loaded,
#         "feature_importance": power_model.get_feature_importance(),
#         "recommendation_model_loaded": recommendation_model.is_loaded
#     }

# @app.post("/api/v1/recommendations/run")
# async def run_recommendations(request: RecommendationRunRequest):
#     """추천 생성 실행 - MCP 서버 트리거"""
#     try:
#         logger.info(f"추천 생성 실행 요청: 디바이스 {request.device_id}, 기준: {request.criteria}")
        
#         # MCP tool 호출을 위한 인자 준비
#         mcp_arguments = {
#             "device_id": request.device_id,
#             "criteria": request.criteria
#         }
        
#         # 선택적 파라미터 추가
#         if request.price_range_percent is not None:
#             mcp_arguments["price_range_percent"] = request.price_range_percent
#         if request.custom_price_min is not None:
#             mcp_arguments["custom_price_min"] = request.custom_price_min
#         if request.custom_price_max is not None:
#             mcp_arguments["custom_price_max"] = request.custom_price_max
        
#         # MCP tool 실행
#         result = await mcp_tools._generate_recommendations_by_criteria(mcp_arguments)
        
#         # 결과 파싱
#         if result and len(result) > 0:
#             recommendation_text = result[0].text
            
#             return {
#                 "status": "success",
#                 "message": "추천 후보군 생성 완료",
#                 "device_id": request.device_id,
#                 "criteria": request.criteria,
#                 "recommendations": recommendation_text,
#                 "timestamp": datetime.now().isoformat()
#             }
#         else:
#             return {
#                 "status": "error",
#                 "message": "추천 생성 실패",
#                 "device_id": request.device_id,
#                 "timestamp": datetime.now().isoformat()
#             }
            
#     except Exception as e:
#         logger.error(f"추천 생성 실행 오류: {str(e)}")
#         raise HTTPException(status_code=500, detail=f"추천 생성 중 오류 발생: {str(e)}")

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