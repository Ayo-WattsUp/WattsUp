package com.ssafy.wattsup.favorite.service;

import org.springframework.data.domain.Page;

import com.ssafy.wattsup.favorite.entity.Favorite;

public interface FavoriteService {

    Page<Favorite> listFavorites(Long userId, int page, int limit);

    /** productId → recId */
    Favorite addFavorite(Long userId, Long recId);

    void removeFavorite(Long userId, Long favoriteId);

    long countByUserId(Long userId);

    /** productId → recId */
    boolean isFavorite(Long userId, Long recId);
}
