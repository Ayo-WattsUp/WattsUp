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

    /** rec_id 기준으로 추천을 즉시 로드하여 목록 조회 */
    @Query("SELECT f FROM Favorite f JOIN FETCH f.recommendation r WHERE f.userId = :userId ORDER BY f.createdAt DESC")
    Page<Favorite> findByUserIdWithRecommendation(@Param("userId") Long userId, Pageable pageable);

    /** userId + recId 중복 체크 */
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
