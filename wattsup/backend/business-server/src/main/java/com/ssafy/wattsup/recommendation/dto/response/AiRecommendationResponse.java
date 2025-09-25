package com.ssafy.wattsup.recommendation.dto.response;

/** AI → BE 응답 DTO (내부 사용) */
public record AiRecommendationResponse(
        String productId,
        Double score,
        String rationale) {
}