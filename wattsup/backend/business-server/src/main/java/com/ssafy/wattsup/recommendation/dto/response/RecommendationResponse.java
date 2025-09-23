package com.ssafy.wattsup.recommendation.dto.response;

/** BE → FE 최종 응답 루트 */
public record RecommendationResponse(
        RecommendationResult recommendation,
        ForecastResponse forecast) {
}
