package com.ssafy.wattsup.recommendation.entity;

import java.time.LocalDateTime;

import com.ssafy.wattsup.product.entity.ProductEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * recommendations 테이블 엔티티
 * - favorite 목록에서 제품명/이미지를 내려주기 위해 product 연관 매핑을 추가했습니다.
 */
@Getter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "recommendations", indexes = {
		@Index(name = "idx_rec_user_device", columnList = "user_id,device_id"),
		@Index(name = "idx_rec_created", columnList = "created_at")
})
public class RecommendationEntity {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "rec_id")
	private Long recId;

	@Column(name = "user_id", nullable = false)
	private Long userId;

	@Column(name = "device_id", nullable = false)
	private Long deviceId;

	@Column(name = "product_id", nullable = false)
	private Long productId;

	@Column(name = "score")
	private Double score;

	@Column(name = "rationale", columnDefinition = "text")
	private String rationale;

	@Column(name = "created_at", insertable = false, updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at", insertable = false, updatable = false)
	private LocalDateTime updatedAt;

	/** ✅ 제품 정보 접근용 (읽기 전용 매핑) */
	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "product_id", referencedColumnName = "product_id", insertable = false, updatable = false)
	private ProductEntity product;
}
