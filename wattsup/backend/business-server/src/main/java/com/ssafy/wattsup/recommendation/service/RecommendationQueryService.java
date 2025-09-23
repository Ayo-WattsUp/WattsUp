package com.ssafy.wattsup.recommendation.service;

import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;

public interface RecommendationQueryService {
    /**
     * 저장된 추천을 조회(권한 확인 + RDB 조회 + Mongo 예측 병합)
     */
    RecommendationResponse getSavedRecommendation(Long userId, Long deviceId);
}
