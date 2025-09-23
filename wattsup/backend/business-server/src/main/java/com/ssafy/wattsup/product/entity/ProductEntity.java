package com.ssafy.wattsup.product.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Date;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Temporal;
import jakarta.persistence.TemporalType;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "products", uniqueConstraints = @UniqueConstraint(name = "uq_category_code", columnNames = { "category",
        "external_code" }))
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "product_id")
    private Long productId;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 16)
    private ProductCategory category;

    @Column(name = "external_code", nullable = false, length = 64)
    private String externalCode;

    @Column(name = "product_name", length = 255)
    private String productName;

    @Column(name = "brand", length = 100)
    private String brand;

    @Column(name = "price")
    private Integer price; // KRW 정수

    @Column(name = "currency", length = 3)
    private String currency; // 기본 'KRW'

    @Temporal(TemporalType.DATE)
    @Column(name = "release_date")
    private Date releaseDate;

    @Column(name = "power_watts", precision = 10, scale = 2)
    private BigDecimal powerWatts;

    @Column(name = "image_url", length = 2048)
    private String imageUrl;

    // DB는 JSON, JPA는 문자열로 매핑 (필요시 JsonType 도입 가능)
    @Column(name = "specifications", columnDefinition = "json")
    private String specifications;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}
