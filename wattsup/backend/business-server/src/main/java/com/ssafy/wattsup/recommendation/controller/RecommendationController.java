package com.ssafy.wattsup.recommendation.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.service.RecommendationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/recommendations")
@RequiredArgsConstructor
@Tag(name = "Recommendations", description = "추천 API")
public class RecommendationController {

    private final RecommendationService recommendationService;

    /**
     * FE → BE: 추천 요청
     * GET /api/v1/recommendations?deviceId=1
     * Authorization: Bearer <JWT>
     */
    @Operation(summary = "추천 요청 (단일 후보 + 예측 포함)")
    @GetMapping
    public ResponseEntity<ApiResponse<RecommendationResponse>> recommend(
            @RequestParam("deviceId") Long deviceId) {

        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        RecommendationResponse payload = recommendationService.getRecommendation(userId, deviceId);
        return ApiResponse.okEntity(payload);
    }
}
