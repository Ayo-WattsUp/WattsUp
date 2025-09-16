package com.ssafy.wattsup.device.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.device.entity.DeviceEntity;

public interface DeviceRepository extends JpaRepository<DeviceEntity, Long> {

    /** 추천 실행 시 소유권 확인 용도 */
    boolean existsByDeviceIdAndUserId(Long deviceId, Long userId);

    /** 필요 시 상세 조회(권한 체크 포함) */
    Optional<DeviceEntity> findByDeviceIdAndUserId(Long deviceId, Long userId);
}
