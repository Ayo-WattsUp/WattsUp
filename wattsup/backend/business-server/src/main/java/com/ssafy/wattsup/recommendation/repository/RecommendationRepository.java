package com.ssafy.wattsup.recommendation.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, Long> {

    boolean existsByUserIdAndBaseDeviceId(Long userId, Long baseDeviceId);

    Optional<RecommendationEntity> findByUserIdAndBaseDeviceId(Long userId, Long baseDeviceId);

    @EntityGraph(attributePaths = "recommendedProduct")
    Page<RecommendationEntity> findByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = "recommendedProduct")
    Optional<RecommendationEntity> findByRecIdAndUserId(Long recId, Long userId);
}
