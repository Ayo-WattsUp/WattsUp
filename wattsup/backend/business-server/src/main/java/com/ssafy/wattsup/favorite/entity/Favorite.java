package com.ssafy.wattsup.favorite.entity;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;

import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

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
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "favorites", indexes = {
        @Index(name = "idx_fav_user_rec", columnList = "user_id,rec_id"),
        @Index(name = "idx_fav_user_created", columnList = "user_id,created_at")
}, uniqueConstraints = {
        @UniqueConstraint(name = "uq_fav", columnNames = { "user_id", "rec_id" })
})
public class Favorite {

    @Id
    @Column(name = "favorite_id")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long favoriteId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** product_id → rec_id */
    @Column(name = "rec_id", nullable = false)
    private Long recId;

    /** 추천 엔티티와의 연관관계 (읽기 전용) */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rec_id", referencedColumnName = "rec_id", insertable = false, updatable = false)
    private RecommendationEntity recommendation;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Favorite() {
    }

    private Favorite(Long userId, Long recId) {
        this.userId = userId;
        this.recId = recId;
    }

    public static Favorite of(Long userId, Long recId) {
        return new Favorite(userId, recId);
    }

    public Long getFavoriteId() {
        return favoriteId;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getRecId() {
        return recId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public RecommendationEntity getRecommendation() {
        return recommendation;
    }
}
