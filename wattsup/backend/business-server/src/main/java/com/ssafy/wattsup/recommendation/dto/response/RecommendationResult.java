package com.ssafy.wattsup.recommendation.dto.response;

/** 최종 응답 중 추천 요약(제품/점수/사유) */
public record RecommendationResult(
                Long productId,
                Double score,
                String rationale) {
}
