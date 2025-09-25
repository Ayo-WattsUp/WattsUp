"""
WattsUp AI Server - FastAPI + MCP 서버
"""
import asyncio, logging, time, httpx, inspect, traceback
from fastapi.responses import Response, JSONResponse
from contextlib import asynccontextmanager
from typing import Optional
from datetime import datetime

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi_mcp import FastApiMCP

from app.core.config import settings
from app.databases.database_mongo import init_mongo, close_mongo
from app.adapters.user_metadata_scheduler import user_metadata_scheduler
from app.workers.daily_pipeline import daily_pipeline as daily_pipeline_worker

from app.services.mcp_http_agent import mcp_agent
from app.adapters.mcp_tools import router as mcp_tools_router
from app.adapters.user_metadata_router import router as user_metadata_router
from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse
from app.adapters.external_api_client import BusinessAPIClient

# ────────────────────────────────────────────────────────────────────────────────
# 로깅 설정
# ────────────────────────────────────────────────────────────────────────────────
logging.basicConfig(level=getattr(logging, settings.log_level.upper()))
logger = logging.getLogger(__name__)
incoming_logger = logging.getLogger("incoming")

# ────────────────────────────────────────────────────────────────────────────────
# 앱 라이프사이클
# ────────────────────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("WattsUp AI Server 시작")
    await init_mongo()
    await user_metadata_scheduler.start()
    await daily_pipeline_worker.start()
    yield
    logger.info("WattsUp AI Server 종료")
    await user_metadata_scheduler.stop()
    await daily_pipeline_worker.stop()
    await close_mongo()

# ────────────────────────────────────────────────────────────────────────────────
# 메인 앱 (외부는 /ai 로 보이지만 내부는 / 로 서비스)
# ────────────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.app_name,
    version=settings.mcp_server_version,
    description="WattsUp AI Server - 전력 사용량 예측 및 제품 추천 서비스",
    lifespan=lifespan,
    root_path="/ai",             # 엣지 프리픽스는 여기서 처리
    docs_url="/docs",            # 외부: /ai/docs
    openapi_url="/openapi.json", # 외부: /ai/openapi.json
    servers=[{"url": "/ai"}],    # OpenAPI servers 힌트 (클라이언트가 절대경로 추론에 도움)
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], allow_credentials=True,
    allow_methods=["*"], allow_headers=["*"],
)

# ────────────────────────────────────────────────────────────────────────────────
# 인입 로깅 미들웨어 (메인)
# ────────────────────────────────────────────────────────────────────────────────
def _real_ip(req: Request) -> str:
    xff = req.headers.get("x-forwarded-for")
    if xff:
        return xff.split(",")[0].strip()
    return req.client.host if req.client else "unknown"

@app.middleware("http")
async def log_incoming_main(request: Request, call_next):
    t0 = time.monotonic()
    path = request.url.path
    method = request.method
    interesting = (
        path.endswith("/openapi.json") or
        path.endswith("/docs") or
        path.startswith("/mcp-tools") or   # 혹시 직접 호출되는 경우
        path.startswith("/mcp")            # 서브앱 경로가 메인까지 올라오는지 관찰
    )
    if interesting:
        incoming_logger.info(
            "[IN] MAIN %s %s q=%s ip=%s ua=%s proto=%s",
            method, path, request.url.query,
            _real_ip(request),
            request.headers.get("user-agent", "-"),
            request.headers.get("x-forwarded-proto", request.url.scheme),
        )
    resp = await call_next(request)
    if interesting:
        dt = (time.monotonic() - t0) * 1000
        incoming_logger.info(
            "[OUT] MAIN %s %s -> %s dur=%.1fms ctype=%s clen=%s",
            method, path, resp.status_code, dt,
            resp.headers.get("content-type", "-"),
            resp.headers.get("content-length", "-"),
        )
    return resp

# ────────────────────────────────────────────────────────────────────────────────
# 라우터 등록(메인) - prefix 주지 말 것!
# ────────────────────────────────────────────────────────────────────────────────
app.include_router(user_metadata_router)
# app.include_router(mcp_tools_router)


# ────────────────────────────────────────────────────────────────────────────────
# MCP 전용 서브앱: /mcp 로 mount → 외부: /ai/mcp/* 
# ────────────────────────────────────────────────────────────────────────────────
mcp_app = FastAPI(
    title="wattsup-ai-server",
    docs_url=None,
    openapi_url="/openapi.json",  # 외부에서는 /ai/mcp/openapi.json 로 노출
    servers=[{"url": "https://j13a201a.p.ssafy.io/ai/mcp"}],
    # servers=[{"url": "/ai/mcp"}],
)

# --- [추가할 부분 시작] ---
# OpenAPI 스키마를 직접 수정하여 불필요한 서버 URL을 제거합니다.
def custom_openapi():
    if mcp_app.openapi_schema:
        return mcp_app.openapi_schema
    
    openapi_schema = get_openapi(
        title=mcp_app.title,
        version=mcp_app.version,
        routes=mcp_app.routes,
    )
    # GMS가 혼동하지 않도록 절대 경로 URL 하나만 남깁니다.
    openapi_schema["servers"] = [
        {"url": "https://j13a201a.p.ssafy.io/ai/mcp"}
    ]
    mcp_app.openapi_schema = openapi_schema
    return mcp_app.openapi_schema

# FastAPI의 openapi() 함수를 우리가 만든 함수로 교체합니다.
from fastapi.openapi.utils import get_openapi
mcp_app.openapi = custom_openapi
# --- [추가할 부분 끝] ---



@mcp_app.api_route("/", methods=["GET", "HEAD","POST", "OPTIONS"])
async def mcp_root_all(request: Request):
    # 간단한 헬스/프루브용. POST도 200으로 응답
    if request.method == "OPTIONS":
        return Response(status_code=204)
    return JSONResponse({
        "ok": True,
        "app": "mcp_app",
        "accepts": ["GET","HEAD","POST","OPTIONS"],
        "openapi": "/mcp/openapi.json",
        "note": "MCP root accepts POST for external probes."
    })

# 서브앱 인입 로깅
@mcp_app.middleware("http")
async def log_incoming_mcp(request: Request, call_next):
    t0 = time.monotonic()
    path = request.url.path
    method = request.method
    interesting = path.endswith("/openapi.json") or path.startswith("/mcp-tools")
    if interesting:
        incoming_logger.info(
            "[IN] MCP  %s %s q=%s ip=%s ua=%s proto=%s",
            method, path, request.url.query,
            (request.headers.get("x-forwarded-for") or (request.client.host if request.client else "unknown")),
            request.headers.get("user-agent", "-"),
            request.headers.get("x-forwarded-proto", request.url.scheme),
        )
    resp = await call_next(request)
    if interesting:
        dt = (time.monotonic() - t0) * 1000
        incoming_logger.info(
            "[OUT] MCP  %s %s -> %s dur=%.1fms ctype=%s clen=%s",
            method, path, resp.status_code, dt,
            resp.headers.get("content-type", "-"),
            resp.headers.get("content-length", "-"),
        )
    return resp

mcp_app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "HEAD", "OPTIONS"],
    allow_headers=["*"],
)

@mcp_app.api_route("/_debug/ping", methods=["GET", "HEAD", "POST", "OPTIONS"])
async def mcp_debug_ping(
    request: Request,
):
    """
    MCP 서브앱용 핑/에코 엔드포인트.
    - 외부 경로: https://<host>/ai/mcp/_debug/ping
    - GET/HEAD/POST/OPTIONS 모두 허용
    """
    # 클라이언트/프록시 관련 힌트
    client = request.client.host if request.client else None
    xfwd_for = request.headers.get("x-forwarded-for")
    xfwd_proto = request.headers.get("x-forwarded-proto")
    host = request.headers.get("host")

    # 바디는 POST일 때만 살짝 확인(크기만)
    body_len = None
    try:
        if request.method == "POST":
            b = await request.body()
            body_len = len(b) if b is not None else 0
    except Exception:
        body_len = -1  # 읽기 실패 표시

    # 응답
    return {
        "ok": True,
        "app": "mcp_app",
        "now": datetime.now().isoformat(),
        "method": request.method,
        "url": str(request.url),
        "client_ip": client,
        "x_forwarded_for": xfwd_for,
        "x_forwarded_proto": xfwd_proto,
        "host_header": host,
        "headers_sample": {
            "user-agent": request.headers.get("user-agent"),
            "accept": request.headers.get("accept"),
            "content-type": request.headers.get("content-type"),
        },
        "body_len": body_len,
        "note": "이 엔드포인트는 배포 확인용 임시 디버그입니다.",
    }

FastApiMCP(mcp_app).mount_http()
mcp_app.include_router(mcp_tools_router)
app.mount("/mcp", mcp_app)

# mcp_app 만들고 나서: 
@mcp_app.middleware("http")
async def _log_all_mcp(req, call_next):
    start = time.time()
    resp = await call_next(req)
    dur = (time.time()-start)*1000
    logger.info("[MCP IN] %s %s -> %s %.1fms UA=%s XFF=%s",
                req.method, req.url.path, resp.status_code, dur,
                req.headers.get("user-agent"), req.headers.get("x-forwarded-for"))
    return resp

# ────────────────────────────────────────────────────────────────────────────────
# 베이직 엔드포인트(메인)
# ────────────────────────────────────────────────────────────────────────────────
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

# ────────────────────────────────────────────────────────────────────────────────
# 추천 실행 엔드포인트
# (내부: /recommendations/run, 외부: /ai/recommendations/run)
# ────────────────────────────────────────────────────────────────────────────────
@app.post("/recommendations/run", response_model=MCPRecommendationResponse)
async def run_recommendations(request: MCPRecommendationRequest):
    try:
        logger.info("추천 실행: user %s, device %s", request.userId, request.deviceId)
        result = await _execute_mcp_recommendation_pipeline(request)
        return result
    except Exception as e:
        logger.error("추천 실행 오류: %s", e)
        raise HTTPException(status_code=500, detail=f"추천 생성 중 오류 발생: {str(e)}")

# ────────────────────────────────────────────────────────────────────────────────
# 추천 파이프라인 내부 실행
# ────────────────────────────────────────────────────────────────────────────────
async def _execute_mcp_recommendation_pipeline(
        request: MCPRecommendationRequest
    ) -> MCPRecommendationResponse:
    """MCP 추천 파이프라인 실행 (sync/async 안전 호출 + 타입 보정 + 자세한 로깅)"""
    try:
        print("######### MCP 파이프라인 실행 #########")

        user_id = getattr(request, "userId", getattr(request, "user_id", None))
        device_id = getattr(request, "deviceId", getattr(request, "device_id", None))
        device_type = getattr(request, "deviceType", getattr(request, "category", None))

        if user_id is None or device_id is None:
            raise ValueError("userId/deviceId가 누락되었습니다.")

        # 엔트리 선택
        func = getattr(mcp_agent, "execute_recommendation", None) \
               or getattr(mcp_agent, "execute_recommendation_chain", None)
        if func is None:
            raise RuntimeError("mcp_agent에 execute_recommendation[_chain]이 없습니다.")

        logger.info("execute_recommendation callable=%r is_coro=%s",
                    func, inspect.iscoroutinefunction(func))

        # 항상 먼저 호출 → 결과가 awaitable이면 await
        try:
            result = func(user_id=user_id, device_id=device_id, device_type=device_type)
        except Exception as call_err:
            logger.exception("execute_recommendation 호출 중 예외: %s", call_err)
            raise

        logger.info("execute_recommendation 반환타입=%s awaitable=%s",
                    type(result), inspect.isawaitable(result))

        if inspect.isawaitable(result):
            try:
                result = await result
            except Exception as await_err:
                logger.exception("execute_recommendation await 중 예외: %s", await_err)
                raise

        if not isinstance(result, dict):
            raise TypeError(f"MCP agent 결과가 dict가 아닙니다: {type(result)} -> {result!r}")

        # 타입 보정
        product_id = str(result.get("productId", result.get("product_id", "")))
        try:
            score = float(result.get("score", 0.0))
        except Exception:
            score = 0.0
        rationale = str(result.get("rationale", ""))

        return MCPRecommendationResponse(productId=product_id, score=score, rationale=rationale)

    except Exception as e:
        logger.error("MCP 추천 파이프라인 오류: %s\n%s", e, traceback.format_exc())
        return MCPRecommendationResponse(productId="error_001", score=0.0, rationale=f"오류: {e}")

# ────────────────────────────────────────────────────────────────────────────────
# 사용자 메타데이터 관련 엔드포인트들
# ────────────────────────────────────────────────────────────────────────────────
@app.get("/user-metadata/scheduler/status")
async def get_scheduler_status():
    try:
        status = user_metadata_scheduler.get_scheduler_status()
        return {
            "status": "success",
            "message": "스케줄러 상태 조회 성공",
            "scheduler_status": status,
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error("스케줄러 상태 조회 오류: %s", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/user-metadata/scheduler/force-update")
async def force_update_user_metadata():
    try:
        logger.info("사용자 메타데이터 강제 업데이트 요청")
        await user_metadata_scheduler.force_update_now()
        return {
            "status": "success",
            "message": "사용자 메타데이터 강제 업데이트 완료",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        logger.error("사용자 메타데이터 강제 업데이트 오류: %s", str(e))
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/user-metadata/cache/stats")
async def get_user_metadata_cache_stats():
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
        logger.error("캐시 통계 조회 오류: %s", str(e))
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
    - external=true     operations/power-deltas 즉시 외부에서 받아와 캐시 갱신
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

# ────────────────────────────────────────────────────────────────────────────────
# 디버그용 라우트 덤프(옵션) — 서버 시작 시 콘솔에 한 번만 출력
# ────────────────────────────────────────────────────────────────────────────────
def _dump_routes():
    try:
        print("==== ROUTES (MAIN) ====")
        for r in app.routes:
            print("MAIN:", getattr(r, "path", r))
        print("==== ROUTES (MCP) ====")
        for r in mcp_app.routes:
            print("MCP :", getattr(r, "path", r))
        print("==== END ROUTES ====")
    except Exception:
        pass

# ────────────────────────────────────────────────────────────────────────────────
# 엔트리포인트
# ────────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    _dump_routes()
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="debug",
        proxy_headers=True,
        forwarded_allow_ips="*",
    )
