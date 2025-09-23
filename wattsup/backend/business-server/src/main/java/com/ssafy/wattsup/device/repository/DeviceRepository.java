package com.ssafy.wattsup.device.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.ssafy.wattsup.device.entity.DeviceEntity;
import com.ssafy.wattsup.product.entity.ProductCategory;

public interface DeviceRepository extends JpaRepository<DeviceEntity, Long> {

    /** 추천 실행 시 소유권 확인 용도 */
    boolean existsByDeviceIdAndUserId(Long deviceId, Long userId);

    /** 필요 시 상세 조회(권한 체크 포함) */
    Optional<DeviceEntity> findByDeviceIdAndUserId(Long deviceId, Long userId);

    /**
     * 리포트 생성 시: 특정 사용자의 모든 기기 + 제품 정보까지 조회
     * (fetch join으로 product를 미리 가져와서 N+1 문제 방지)
     */
    @Query("SELECT d FROM DeviceEntity d LEFT JOIN FETCH d.product p WHERE d.user.userId = :userId")
    List<DeviceEntity> findByUserIdWithProduct(@Param("userId") Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @org.springframework.transaction.annotation.Transactional
    @Query("DELETE FROM DeviceEntity d WHERE d.userId = :userId")
    void deleteByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT p.category
            FROM DeviceEntity d
            LEFT JOIN d.product p
            WHERE d.deviceId = :deviceId AND d.userId = :userId
            """)
    ProductCategory findCategoryByDeviceAndUser(@Param("deviceId") Long deviceId, @Param("userId") Long userId);

}
