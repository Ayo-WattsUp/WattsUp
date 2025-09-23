package com.ssafy.wattsup.favorite.service;

import org.springframework.data.domain.Page;

import com.ssafy.wattsup.favorite.domain.Favorite;

public interface FavoriteService {

    Page<Favorite> listFavorites(Long userId, int page, int limit);

    Favorite addFavorite(Long userId, Long productId);

    void removeFavorite(Long userId, Long favoriteId);

    long countByUserId(Long userId);

    boolean isFavorite(Long userId, Long productId);
}