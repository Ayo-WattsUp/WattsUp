package com.ssafy.wattsup.recommendation.dto.request;

/** BE → AI 요청 DTO */
public record AiRecommendationRequest(
        Long userId,
        Long deviceId,
        String category // enum name (AIRCON|FRIDGE|TV|WASHER|OTHER) or null
) {
}
