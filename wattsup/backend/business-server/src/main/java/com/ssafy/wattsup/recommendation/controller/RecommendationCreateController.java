package com.ssafy.wattsup.recommendation.controller;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.service.RecommendationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/recommendations")
@RequiredArgsConstructor
@Tag(name = "Recommendations", description = "추천 API")
@Validated
public class RecommendationCreateController {

    private final RecommendationService recommendationService;

    /**
     * POST /api/v1/recommendations?deviceId=1
     * Authorization: Bearer <JWT>
     * - AI 후보 1건 요청 → RDB 저장(recId) → Mongo 예측 병합 → 201 Created
     */
    @Operation(summary = "AI 추천 생성(실행) - AI 호출 + RDB 저장 + Mongo 예측 포함")
    @PostMapping
    public ResponseEntity<ApiResponse<RecommendationResponse>> create(
            @RequestParam("deviceId") @Min(1) Long deviceId) {

        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        RecommendationResponse payload = recommendationService.getRecommendation(userId, deviceId);

        // ✅ 생성된 recId를 Location으로 노출
        Long recId = payload.recommendation().recId();
        URI location = URI.create("/api/v1/recommendations/saved?recId=" + recId);

        return ResponseEntity.created(location)
                .body(ApiResponse.ok(payload));
    }
}
