package com.ssafy.wattsup.recommendation.dto.response;

/**
 * 최종 추천 정보
 * - recId: DB에 저장된 recommendations.rec_id (신규)
 * - productId: 추천된 제품 ID
 * - score: AI 점수(없을 수 있음)
 * - rationale: 추천 사유
 */
public record RecommendationResult(
        Long recId,
        Long productId,
        Double score,
        String rationale) {
}
