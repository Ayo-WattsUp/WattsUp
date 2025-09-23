package com.ssafy.wattsup.favorite.dto.response;

import java.time.Instant;

import com.ssafy.wattsup.favorite.domain.Favorite;
import com.ssafy.wattsup.product.entity.ProductEntity;

public class FavoriteResponse {

    private final Long favoriteId;
    private final Long productId;
    private final String productName;
    private final String productImageUrl;
    private final Instant createdAt;

    public FavoriteResponse(Long id, Long productId, String productName, String productImageUrl, Instant createdAt) {
        this.favoriteId = id;
        this.productId = productId;
        this.productName = productName;
        this.productImageUrl = productImageUrl;
        this.createdAt = createdAt;
    }

    public static FavoriteResponse from(Favorite f) {
        ProductEntity product = f.getProduct();
        String productName = product != null ? product.getProductName() : null;
        String productImageUrl = product != null ? product.getImageUrl() : null;
        
        return new FavoriteResponse(f.getFavoriteId(), f.getProductId(), productName, productImageUrl, f.getCreatedAt());
    }

    public Long getFavoriteId() {
        return favoriteId;
    }

    public Long favoriteId() {
        return favoriteId;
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

    public Instant getCreatedAt() {
        return createdAt;
    }
}
