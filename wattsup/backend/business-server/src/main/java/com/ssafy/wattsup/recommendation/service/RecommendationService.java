package com.ssafy.wattsup.recommendation.service;

import org.springframework.data.domain.Pageable;

import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;

public interface RecommendationService {

    RecommendationResponse run(Long userId, Long deviceId);

    PageResponse<RecommendationResponse> listMine(Long userId, Pageable pageable);

    RecommendationResponse getDetail(Long userId, Long recId);
}
