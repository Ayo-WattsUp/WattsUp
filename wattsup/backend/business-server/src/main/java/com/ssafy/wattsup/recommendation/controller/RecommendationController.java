package com.ssafy.wattsup.recommendation.controller;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.recommendation.dto.request.RunRecommendationRequest;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.service.RecommendationService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/recommendations")
@RequiredArgsConstructor
@Validated
@Tag(name = "Recommendations", description = "추천 API")
public class RecommendationController {

    private final RecommendationService recommendationService;

    @Operation(summary = "추천 생성(실행) - userId는 JWT에서 추출, body에는 deviceId만")
    @PostMapping("/run")
    public ResponseEntity<ApiResponse<RecommendationResponse>> run(@Valid @RequestBody RunRecommendationRequest req) {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        RecommendationResponse resp = recommendationService.run(userId, req.getDeviceId());
        return ApiResponse.okEntity(resp);
    }

    @Operation(summary = "내 추천 목록 조회 (페이징)")
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<RecommendationResponse>>> list(
            @Parameter(description = "페이지(0부터)") @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @Parameter(description = "페이지 크기") @RequestParam(name = "size", defaultValue = "20") @Min(1) int size,
            @Parameter(description = "정렬: createdAt,desc | createdAt,asc") @RequestParam(name = "sort", defaultValue = "createdAt,desc") String sort) {

        Long userId = SecurityUtils.getCurrentUserIdOrThrow();

        // === 정렬 화이트리스트(보안/안정성) ===
        String prop = "createdAt";
        String dir = "desc";
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",");
            String p = parts.length > 0 ? parts[0].trim() : "createdAt";
            String d = parts.length > 1 ? parts[1].trim().toLowerCase() : "desc";
            // 화이트리스트: createdAt만 허용
            if ("createdAt".equals(p))
                prop = p; // 다른 값은 무시하고 기본값 유지
            // 방향 화이트리스트
            if ("asc".equals(d) || "desc".equals(d))
                dir = d;
        }
        Sort sortObj = Sort.by("asc".equals(dir) ? Sort.Direction.ASC : Sort.Direction.DESC, prop);

        Pageable pageable = PageRequest.of(page, size, sortObj);
        PageResponse<RecommendationResponse> resp = recommendationService.listMine(userId, pageable);
        return ApiResponse.okEntity(resp);
    }

    @Operation(summary = "추천 상세 조회")
    @GetMapping("/{recId}")
    public ResponseEntity<ApiResponse<RecommendationResponse>> get(
            @Parameter(description = "추천 ID", required = true) @PathVariable("recId") Long recId) {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        RecommendationResponse resp = recommendationService.getDetail(userId, recId);
        return ApiResponse.okEntity(resp);
    }
}
