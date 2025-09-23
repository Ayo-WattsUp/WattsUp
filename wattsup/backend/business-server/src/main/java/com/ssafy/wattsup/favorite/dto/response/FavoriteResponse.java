package com.ssafy.wattsup.favorite.dto.response;

import java.time.Instant;

import com.ssafy.wattsup.favorite.entity.Favorite;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

/**
 * 즐겨찾기 목록 아이템 응답 DTO
 * - 제품명/이미지 포함
 */
public class FavoriteResponse {

    private final Long favoriteId;
    private final Long recId;

    /** 추천이 가리키는 실제 productId (편의 제공) */
    private final Long productId;

    /** ✅ 제품명/이미지 추가 */
    private final String productName;
    private final String productImageUrl;

    private final String rationale;
    private final Double score;
    private final Instant createdAt;

    public FavoriteResponse(
            Long favoriteId,
            Long recId,
            Long productId,
            String productName,
            String productImageUrl,
            String rationale,
            Double score,
            Instant createdAt) {
        this.favoriteId = favoriteId;
        this.recId = recId;
        this.productId = productId;
        this.productName = productName;
        this.productImageUrl = productImageUrl;
        this.rationale = rationale;
        this.score = score;
        this.createdAt = createdAt;
    }

    public static FavoriteResponse from(Favorite f) {
        RecommendationEntity r = f.getRecommendation();
        Long productId = r != null ? r.getProductId() : null;
        String rationale = r != null ? r.getRationale() : null;
        Double score = r != null ? r.getScore() : null;

        String productName = null;
        String productImageUrl = null;
        if (r != null) {
            ProductEntity p = r.getProduct();
            if (p != null) {
                productName = p.getProductName();
                productImageUrl = p.getImageUrl();
            }
        }

        return new FavoriteResponse(
                f.getFavoriteId(),
                f.getRecId(),
                productId,
                productName,
                productImageUrl,
                rationale,
                score,
                f.getCreatedAt());
    }

    public Long getFavoriteId() {
        return favoriteId;
    }

    public Long getRecId() {
        return recId;
    }

    public Long getProductId() {
        return productId;
    }

    public String getProductName() {
        return productName;
    }

    public String getProductImageUrl() {
        return productImageUrl;
    }

    public String getRationale() {
        return rationale;
    }

    public Double getScore() {
        return score;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
