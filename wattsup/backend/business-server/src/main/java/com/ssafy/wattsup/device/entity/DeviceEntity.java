package com.ssafy.wattsup.device.entity;

import java.time.OffsetDateTime;

import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.user.entity.UserEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "devices", indexes = {
        @Index(name = "idx_devices_user", columnList = "user_id"),
        @Index(name = "idx_devices_user_stid", columnList = "user_id, st_device_id")
}, uniqueConstraints = {
        @UniqueConstraint(name = "uq_user_device", columnNames = { "user_id", "st_device_id" })
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeviceEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "device_id")
    private Long deviceId;

    /** 소유 사용자 ID (FK: users.user_id). */
    @Column(name = "user_id", nullable = false, insertable = false, updatable = false)
    private Long userId;

    /** 매핑된 제품 ID (nullable) */
    @Column(name = "product_id", insertable = false, updatable = false)
    private Long productId;

    /** SmartThings 측 device id */
    @Column(name = "st_device_id", nullable = false, length = 255)
    private String stDeviceId;

    @Column(name = "device_name", length = 100)
    private String deviceName;

    @Column(name = "model_name", length = 100)
    private String modelName;

    @Column(name = "manufacturer", length = 100)
    private String manufacturer;

    @Column(name = "release_year")
    private String releaseYear;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "created_at", nullable = false, columnDefinition = "timestamp default current_timestamp")
    private OffsetDateTime createdAt;

    /** ===================== 연관관계 매핑 (읽기 전용) ===================== */

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", referencedColumnName = "user_id", insertable = false, updatable = false)
    private UserEntity user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", referencedColumnName = "product_id", insertable = false, updatable = false)
    private ProductEntity product;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = OffsetDateTime.now();
        }
    }
}
