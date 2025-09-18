package com.ssafy.wattsup.favorite.dto.request;

import jakarta.validation.constraints.NotNull;

public class FavoriteCreateRequest {

    @NotNull
    private Long productId;

    public Long getProductId() {
        return productId;
    }
}
