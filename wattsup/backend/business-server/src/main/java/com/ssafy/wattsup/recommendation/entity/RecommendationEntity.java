package com.ssafy.wattsup.recommendation.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "recommendations", indexes = {
		@Index(name = "idx_reco_user", columnList = "user_id"),
		@Index(name = "idx_reco_user_device", columnList = "user_id, device_id"),
		@Index(name = "idx_reco_created_at", columnList = "created_at"),
		@Index(name = "idx_reco_rec_id", columnList = "rec_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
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

	@CreationTimestamp
	@Column(name = "created_at", updatable = false, columnDefinition = "timestamp")
	private LocalDateTime createdAt;

	@UpdateTimestamp
	@Column(name = "updated_at", columnDefinition = "timestamp")
	private LocalDateTime updatedAt;
}
