package com.ssafy.wattsup.recommendation.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, Long> {

    Optional<RecommendationEntity> findTopByUserIdAndDeviceIdOrderByCreatedAtDescRecIdDesc(Long userId, Long deviceId);

    // 선택: recId + userId로 바로 조회
    Optional<RecommendationEntity> findByRecIdAndUserId(Long recId, Long userId);

    long deleteByUserId(Long userId);
}
