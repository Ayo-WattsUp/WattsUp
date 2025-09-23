package com.ssafy.wattsup.favorite.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ssafy.wattsup.favorite.domain.Favorite;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    Page<Favorite> findByUserId(Long userId, Pageable pageable);
    
    // Product 정보와 함께 즐겨찾기 목록 조회
    @Query("SELECT f FROM Favorite f JOIN FETCH f.product p WHERE f.userId = :userId ORDER BY f.createdAt DESC")
    Page<Favorite> findByUserIdWithProduct(@Param("userId") Long userId, Pageable pageable);

    boolean existsByUserIdAndProductId(Long userId, Long productId);

    // 성능 개선을 위한 메서드 추가
    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.favoriteId = :favoriteId AND f.userId = :userId")
    int deleteByFavoriteIdAndUserId(@Param("favoriteId") Long favoriteId, @Param("userId") Long userId);

    boolean existsByFavoriteId(Long favoriteId);

    long countByUserId(Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Favorite f WHERE f.userId = :userId")
    int deleteAllByUserId(@Param("userId") Long userId);
}
