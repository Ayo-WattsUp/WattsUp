from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse

# 2) 폴백 진입점 (별도 모듈로 옮기는 것을 권장: app/services/reco_fallback.py)
async def _fallback_recommendation_pipeline(request: MCPRecommendationRequest) -> MCPRecommendationResponse:
    """
    - 추천 후보(나중에 교체 가능) 로드
    - 사용자 컨텍스트 로드
    - LLM에 근거 생성 요청
    - 최종 {productId, score, rationale} 조립
    """
    # ---- TODO: 이 부분은 다음 단계에서 네가 주는 코드 스타일/모듈에 맞춰 상세 구현 ----
    # placeholder 구조만 제공 (제품은 나중에 쉽게 바꿀 수 있도록 함수 분리)
    candidates = await get_fixed_fallback_candidates()   # 교체 가능 훅
    user_ctx   = await load_user_context(request.userId) # 사용자 컨텍스트 수집 훅
    choice     = choose_best_candidate(candidates, user_ctx)  # 간단 점수화/선정 훅(또는 LLM에 넘기기 전 프리랭크)

    rationale  = await build_llm_rationale(
        user=user_ctx,
        candidate=choice,
        alt_candidates=candidates,
        device_id=request.deviceId,
    )

    return MCPRecommendationResponse(
        productId=str(choice.product_id),
        score=float(choice.score),       # 0~1 스케일 권장
        rationale=rationale
    )