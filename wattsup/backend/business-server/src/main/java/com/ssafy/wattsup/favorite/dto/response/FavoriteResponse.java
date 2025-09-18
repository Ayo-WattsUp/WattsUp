package com.ssafy.wattsup.favorite.dto.response;

import java.time.Instant;

import com.ssafy.wattsup.favorite.domain.Favorite;

public class FavoriteResponse {

    private final Long favoriteId;
    private final Long productId;
    private final Instant createdAt;

    public FavoriteResponse(Long id, Long productId, Instant createdAt) {
        this.favoriteId = id;
        this.productId = productId;
        this.createdAt = createdAt;
    }

    public static FavoriteResponse from(Favorite f) {
        return new FavoriteResponse(f.getFavoriteId(), f.getProductId(), f.getCreatedAt());
    }

    public Long favoriteId() {
        return favoriteId;
    }

    public Long getProductId() {
        return productId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
