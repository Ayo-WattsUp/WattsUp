package com.ssafy.wattsup.recommendation.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.service.RecommendationQueryService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/recommendations")
@RequiredArgsConstructor
@Tag(name = "Recommendations", description = "추천 API")
public class RecommendationSavedController {

    private final RecommendationQueryService recommendationQueryService;

    /**
     * 저장된 추천 조회 (AI 호출 없음)
     * GET /api/v1/recommendations/saved?deviceId=1
     * Authorization: Bearer <JWT>
     */
    @Operation(summary = "저장된 추천 조회 - RDB 조회 + Mongo 예측 포함")
    @GetMapping("/saved")
    public ResponseEntity<ApiResponse<RecommendationResponse>> getSaved(
            @RequestParam("deviceId") Long deviceId) {

        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        RecommendationResponse payload = recommendationQueryService.getSavedRecommendation(userId, deviceId);
        return ApiResponse.okEntity(payload);
    }
}
