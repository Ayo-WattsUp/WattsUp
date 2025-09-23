package com.ssafy.wattsup.recommendation.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, Long> {

    Optional<RecommendationEntity> findByUserIdAndDeviceId(Long userId, Long deviceId);

    long deleteByUserId(Long userId);
}
