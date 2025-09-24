package com.ssafy.wattsup.recommendation.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

public interface RecommendationRepository extends JpaRepository<RecommendationEntity, Long> {

    /** userId + deviceId 기준으로 가장 최신(동일 시 rec_id 큰 것 우선) 1건 */
    Optional<RecommendationEntity> findTopByUserIdAndDeviceIdOrderByCreatedAtDescRecIdDesc(Long userId, Long deviceId);

    long deleteByUserId(Long userId);
}
