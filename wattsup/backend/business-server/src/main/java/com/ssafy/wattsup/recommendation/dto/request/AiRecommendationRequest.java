package com.ssafy.wattsup.recommendation.dto.request;

/** BE → AI 요청 DTO */
public record AiRecommendationRequest(
        Long userId,
        Long deviceId,
        String deviceType) {
}