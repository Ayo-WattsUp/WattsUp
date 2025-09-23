package com.ssafy.wattsup.favorite.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ssafy.wattsup.favorite.entity.Favorite;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    Page<Favorite> findByUserId(Long userId, Pageable pageable);

    /**
     * ✅ 즐겨찾기 목록을 추천/제품까지 즉시 로드
     * - Favorite -> RecommendationEntity r -> ProductEntity p
     * - 제품명/이미지 접근을 위해 product를 fetch join
     */
    @Query("""
            SELECT f
            FROM Favorite f
            JOIN FETCH f.recommendation r
            LEFT JOIN FETCH r.product p
            WHERE f.userId = :userId
            ORDER BY f.createdAt DESC
            """)
    Page<Favorite> findByUserIdWithRecommendation(@Param("userId") Long userId, Pageable pageable);

    boolean existsByUserIdAndRecId(Long userId, Long recId);

    @Modifying
    @Query("DELETE FROM Favorite f WHERE f.favoriteId = :favoriteId AND f.userId = :userId")
    int deleteByFavoriteIdAndUserId(@Param("favoriteId") Long favoriteId, @Param("userId") Long userId);

    boolean existsByFavoriteId(Long favoriteId);

    long countByUserId(Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Favorite f WHERE f.userId = :userId")
    int deleteAllByUserId(@Param("userId") Long userId);
}
