"""
WattsUp AI Server - FastAPI + MCP 서버
"""
import asyncio, logging, time, httpx, inspect

from contextlib import asynccontextmanager
from typing import List, Dict, Any, Optional
from datetime import datetime

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, Query, APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi_mcp import FastApiMCP
from pydantic import BaseModel

from app.core.config import settings
# from app.schemas import (
#     RecommendationRunRequest, RecommendationResponse, ProductRecommendation,
#     RealTimeData, ModelInferenceResult,
#     UserMetadataRequest, UserMetadataResponse, UserMetadata
# )
# from app.adapters.mcp_tools import mcp_tools, FastAPIMCPAdapter
# from app.adapters.ml_model import power_model, recommendation_model
# from app.adapters.realtime_processor import realtime_processor, data_collector
from app.databases.database import get_db, db_manager
from app.adapters.user_metadata_router import router as user_metadata_router
from app.adapters.user_metadata_scheduler import user_metadata_scheduler

# from app.schemas.common import RealTimeData
from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse

from app.workers.daily_pipeline import daily_pipeline as daily_pipeline_worker
from app.databases.database_mongo import init_mongo, close_mongo

from app.services.mcp_http_agent import mcp_agent
from app.adapters.mcp_tools import router as mcp_tools_router
from app.adapters.external_api_client import BusinessAPIClient

from prometheus_fastapi_instrumentator import Instrumentator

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
    # if not power_model.load_model():
    #     logger.warning("모델 로드 실패, 더미 모델 생성")
    #     power_model.create_dummy_model()
    
    # if not recommendation_model.load_model():
    #     logger.warning("추천 모델 로드 실패")
    
    # 실시간 처리 시작
    # realtime_processor.start()
    
    # 사용자 메타데이터 스케줄러 시작
    await user_metadata_scheduler.start()
    
    # 시뮬레이션 데이터 수집 시작 (개발용)
    # test_users = ["user_001", "user_002", "user_003"]
    # data_collector.start_simulation(test_users)
    
    await daily_pipeline_worker.start()
    yield
    
    # 종료 시 실행
    logger.info("WattsUp AI Server 종료")
    await user_metadata_scheduler.stop()
    # data_collector.stop_simulation()
    # realtime_processor.stop()
    await daily_pipeline_worker.stop()
    await close_mongo()

# FastAPI 앱 생성: 외부 프리픽스는 root_path로만 처리
app = FastAPI(
    title=settings.app_name,
    version=settings.mcp_server_version,
    description="WattsUp AI Server - 전력 사용량 예측 및 제품 추천 서비스",
    lifespan=lifespan,
    root_path="/ai",            # ★ 엣지 프리픽스는 여기서 처리
    docs_url="/docs",           # 외부 경로는 /ai/docs 로 자동 노출
    openapi_url="/openapi.json" # 외부 경로는 /ai/openapi.json 로 자동 노출
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

# 사용자 메타데이터 라우터 등록 (prefix 주지 말 것!)
app.include_router(user_metadata_router)
# MCP 툴 라우터 등록 (내부에서 prefix를 두지 않았다면 그대로)
app.include_router(mcp_tools_router)

# MCP 전용 서브앱 → /mcp 에 mount (외부: /ai/mcp/*)
mcp_app = FastAPI(
    title="WattsUp MCP",
    docs_url=None,
    openapi_url="/openapi.json"  # 외부에서는 /ai/mcp/openapi.json 로 노출됨
)
FastApiMCP(mcp_app).mount_http()
app.mount("/mcp", mcp_app)

# 루트/헬스 (내부는 /, 외부는 /ai/ 로 보임)
@app.get("/")
async def root():
    return {
        "message": "WattsUp AI Server",
        "version": settings.mcp_server_version,
        "status": "running",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

# 추천 실행 (내부: /recommendations/run, 외부: /ai/recommendations/run)
@app.post("/recommendations/run", response_model=MCPRecommendationResponse)
async def run_recommendations(request: MCPRecommendationRequest):
    try:
        logger.info(f"추천 생성 실행 요청: 사용자 {request.userId}, 디바이스 {request.deviceId}")
        recommendation_result = await _execute_mcp_recommendation_pipeline(request)
        print("######### MCP 추천 파이프라인 실행 완료 #########")
        print(recommendation_result)
        return recommendation_result
    except Exception as e:
        logger.error(f"추천 생성 실행 오류: {str(e)}")
        raise HTTPException(status_code=500, detail=f"추천 생성 중 오류 발생: {str(e)}")

async def _execute_mcp_recommendation_pipeline(
        request: MCPRecommendationRequest
    ) -> MCPRecommendationResponse:
    """MCP 추천 파이프라인 실행 (sync/async 안전 호출 + 타입 보정)"""
    try:
        print("######### MCP 추천 파이프라인 실행 #########")

        # 요청 필드
        user_id = getattr(request, "userId", getattr(request, "user_id", None))
        device_id = getattr(request, "deviceId", getattr(request, "device_id", None))

        # device_type 은 deviceType 우선, 없으면 category 사용
        device_type = getattr(request, "deviceType", None)
        if not device_type:
            # pydantic 모델에 category 필드가 추가되어 있으므로 여기서 접근 가능
            device_type = getattr(request, "category", None)

        if user_id is None or device_id is None:
            raise ValueError("userId/deviceId가 누락되었습니다.")

        # 엔트리 선택
        func = getattr(mcp_agent, "execute_recommendation", None)
        if func is None:
            func = getattr(mcp_agent, "execute_recommendation_chain", None)
        if func is None:
            raise RuntimeError("mcp_agent에 execute_recommendation[_chain]이 없습니다.")

        # 디버그
        logger.info(f"execute_recommendation is_coro={inspect.iscoroutinefunction(func)}")

        # sync/async 안전 호출
        if inspect.iscoroutinefunction(func):
            raw = await func(user_id=user_id, device_id=device_id, device_type=device_type)
        else:
            raw = func(user_id=user_id, device_id=device_id, device_type=device_type)
            if inspect.isawaitable(raw):
                raw = await raw

        if not isinstance(raw, dict):
            raise TypeError(f"MCP agent 결과가 dict가 아닙니다: {type(raw)}")

        # 타입 보정 (productId는 str 스키마)
        product_id = str(raw.get("productId", raw.get("product_id", "")))
        try:
            score = float(raw.get("score", 0.0))
        except Exception:
            score = 0.0
        rationale = str(raw.get("rationale", ""))

        return MCPRecommendationResponse(
            productId=product_id,
            score=score,
            rationale=rationale
        )

    except Exception as e:
        logger.error(f"MCP 추천 파이프라인 오류: {e}")
        return MCPRecommendationResponse(
            productId="error_001",
            score=0.0,
            rationale=f"오류: {e}"
        )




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

@app.post("/debug/pipeline/run-once")
async def debug_pipeline_run_once(
        day: Optional[str] = Query(None, description="YYYY-MM-DD, 미지정 시 오늘"),
        dummy: Optional[bool] = Query(None, description="더미 강제 사용 여부"),
        external: bool = Query(False, description="외부 API 즉시 호출/강제 갱신"),
        house: Optional[str] = Query(None, description="특정 houseId만 처리")
    ):
        """
        스케줄 무시하고 즉시 한 번 실행.
        - day=2025-09-23  같은 방식으로 날짜 지정
        - dummy=true/false  더미 시드 강제 여부
        - external=true     operations/power-deltas를 즉시 외부에서 받아와 캐시 갱신
        - house=HOUSE_ID    특정 집만 추론
        """
        client = BusinessAPIClient()
        try:
            res = await daily_pipeline_worker.run_once(
                client=client,
                day=day,
                force_dummy=dummy,
                force_external_fetch=external,
                house_filter=house,
            )
            return res
        finally:
            await client.close()
            
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )