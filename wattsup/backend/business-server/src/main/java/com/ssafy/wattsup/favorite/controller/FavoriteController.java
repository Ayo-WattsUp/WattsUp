package com.ssafy.wattsup.favorite.controller;

import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.favorite.domain.Favorite;
import com.ssafy.wattsup.favorite.dto.FavoriteCreateRequest;
import com.ssafy.wattsup.favorite.dto.FavoriteResponse;
import com.ssafy.wattsup.favorite.service.FavoriteService;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/api/v1/favorites")
@Validated
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    /**
     * 즐겨찾기 목록 조회
     */
    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> list(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) int page,
            @RequestParam(name = "limit", defaultValue = "20") @Min(1) @Max(100) int limit) {
        
        Long userId = extractUserId(principal);
        Page<Favorite> result = favoriteService.listFavorites(userId, page, limit);
        
        Map<String, Object> payload = Map.of(
                "items", result.getContent().stream()
                    .map(FavoriteResponse::from)
                    .collect(Collectors.toList()),
                "pagination", Map.of(
                    "page", result.getNumber(),
                    "size", result.getSize(),
                    "totalElements", result.getTotalElements(),
                    "totalPages", result.getTotalPages(),
                    "first", result.isFirst(),
                    "last", result.isLast()
                )
        );
        
        return ApiResponse.okEntity(payload);
    }

    /**
     * 즐겨찾기 추가
     */
    @PostMapping
    public ResponseEntity<ApiResponse<FavoriteResponse>> create(
            @AuthenticationPrincipal OAuth2User principal,
            @RequestBody @Validated FavoriteCreateRequest request) {
        
        Long userId = extractUserId(principal);
        Favorite saved = favoriteService.addFavorite(userId, request.getProductId());
        
        return ApiResponse.created(FavoriteResponse.from(saved));
    }

    /**
     * 즐겨찾기 삭제
     */
    @DeleteMapping("/{favoriteId}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long favoriteId) {
        
        Long userId = extractUserId(principal);
        favoriteService.removeFavorite(userId, favoriteId);
        
        return ApiResponse.noContent();
    }

    /**
     * 추가 유틸리티 엔드포인트들 (필요시 사용)
     */
    
    @GetMapping("/count")
    public ResponseEntity<ApiResponse<Map<String, Object>>> count(
            @AuthenticationPrincipal OAuth2User principal) {
        
        Long userId = extractUserId(principal);
        long count = favoriteService.countByUserId(userId);
        
        return ApiResponse.okEntity(Map.of("count", count));
    }

    @GetMapping("/check/{productId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> checkFavorite(
            @AuthenticationPrincipal OAuth2User principal,
            @PathVariable Long productId) {
        
        Long userId = extractUserId(principal);
        boolean isFavorite = favoriteService.isFavorite(userId, productId);
        
        return ApiResponse.okEntity(Map.of("isFavorite", isFavorite));
    }

    private Long extractUserId(OAuth2User principal) {
        if (principal == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        
        Object id = principal.getAttributes().getOrDefault("user_id",
                principal.getAttributes().getOrDefault("id",
                        principal.getAttributes().getOrDefault("sub", null)));
        
        if (id == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "사용자 ID를 찾을 수 없습니다.");
        }
        
        try {
            if (id instanceof Number) {
                return ((Number) id).longValue();
            }
            return Long.valueOf(id.toString());
        } catch (NumberFormatException e) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "유효하지 않은 사용자 ID입니다: " + id);
        }
    }
}
