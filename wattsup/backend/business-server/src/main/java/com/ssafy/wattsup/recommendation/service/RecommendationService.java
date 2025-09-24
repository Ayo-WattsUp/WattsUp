package com.ssafy.wattsup.recommendation.service;

import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;

public interface RecommendationService {
    RecommendationResponse getRecommendation(Long userId, Long deviceId);
}
