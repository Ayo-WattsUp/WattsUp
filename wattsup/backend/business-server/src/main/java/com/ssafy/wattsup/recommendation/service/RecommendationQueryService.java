package com.ssafy.wattsup.recommendation.service;

import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;

public interface RecommendationQueryService {
    /**
     * 저장된 추천을 조회(권한 확인 + RDB 조회 + Mongo 예측 병합)
     * 
     * @param userId 로그인 사용자
     * @param recId  추천 레코드 ID
     */
    RecommendationResponse getSavedRecommendation(Long userId, Long recId);
}
