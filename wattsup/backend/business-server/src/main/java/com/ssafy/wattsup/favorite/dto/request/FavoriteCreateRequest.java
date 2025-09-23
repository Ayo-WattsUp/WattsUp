package com.ssafy.wattsup.favorite.dto.request;

import jakarta.validation.constraints.NotNull;

public class FavoriteCreateRequest {

    /** productId → recId */
    @NotNull
    private Long recId;

    public Long getRecId() {
        return recId;
    }
}
