package com.ssafy.wattsup.recommendation.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, Long> {

    boolean existsByUserIdAndBaseDeviceId(Long userId, Long baseDeviceId);

    Optional<RecommendationEntity> findByUserIdAndBaseDeviceId(Long userId, Long baseDeviceId);

    @EntityGraph(attributePaths = "recommendedProduct")
    Page<RecommendationEntity> findByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = "recommendedProduct")
    Optional<RecommendationEntity> findByRecIdAndUserId(Long recId, Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query(value = """
            DELETE r
              FROM recommendations r
              INNER JOIN devices d ON r.device_id = d.device_id
             WHERE d.user_id = :userId
            """, nativeQuery = true)
    int deleteByUserIdViaDevice(@Param("userId") Long userId);
}
