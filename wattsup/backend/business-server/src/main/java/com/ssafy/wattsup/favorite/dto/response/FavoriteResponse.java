package com.ssafy.wattsup.favorite.dto.response;

import java.time.Instant;

import com.ssafy.wattsup.favorite.entity.Favorite;
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public class FavoriteResponse {

    private final Long favoriteId;
    private final Long recId;
    /** 추천이 가리키는 실제 productId (편의 제공) */
    private final Long productId;
    private final String rationale;
    private final Double score;
    private final Instant createdAt;

    public FavoriteResponse(Long favoriteId, Long recId, Long productId, String rationale, Double score,
            Instant createdAt) {
        this.favoriteId = favoriteId;
        this.recId = recId;
        this.productId = productId;
        this.rationale = rationale;
        this.score = score;
        this.createdAt = createdAt;
    }

    public static FavoriteResponse from(Favorite f) {
        RecommendationEntity r = f.getRecommendation();
        Long productId = r != null ? r.getProductId() : null;
        String rationale = r != null ? r.getRationale() : null;
        Double score = r != null ? r.getScore() : null;

        return new FavoriteResponse(
                f.getFavoriteId(),
                f.getRecId(),
                productId,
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
