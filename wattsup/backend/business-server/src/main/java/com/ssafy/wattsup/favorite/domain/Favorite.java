package com.ssafy.wattsup.favorite.domain;

import java.time.Instant;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;

import com.ssafy.wattsup.product.entity.ProductEntity;

@Entity
@Table(name = "favorites",
        indexes = {
                @Index(name = "idx_fav_user_product", columnList = "user_id,product_id"),
                @Index(name = "idx_fav_user_created", columnList = "user_id,created_at")
        },
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_fav", columnNames = {"user_id", "product_id"})
        })
public class Favorite {

    @Id
    @Column(name = "favorite_id")
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long favoriteId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", insertable = false, updatable = false)
    private ProductEntity product;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Favorite() {
    }

    private Favorite(Long userId, Long productId) {
        this.userId = userId;
        this.productId = productId;
    }

    public static Favorite of(Long userId, Long productId) {
        return new Favorite(userId, productId);
    }

    public Long getFavoriteId() {
        return favoriteId;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getProductId() {
        return productId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public ProductEntity getProduct() {
        return product;
    }
}