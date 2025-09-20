package com.ssafy.wattsup.product.repository;

import java.util.Objects;

import org.springframework.data.jpa.domain.Specification;

import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.product.entity.ProductEntity;

public final class ProductSpecs {

    private ProductSpecs() {
    }

    public static Specification<ProductEntity> categoryEq(ProductCategory category) {
        return (root, cq, cb) -> category == null ? cb.conjunction() : cb.equal(root.get("category"), category);
    }

    public static Specification<ProductEntity> brandEq(String brand) {
        return (root, cq, cb) -> (brand == null || brand.isBlank()) ? cb.conjunction()
                : cb.equal(cb.lower(root.get("brand")), brand.toLowerCase());
    }

    public static Specification<ProductEntity> keywordLike(String keyword) {
        return (root, cq, cb) -> {
            if (keyword == null || keyword.isBlank())
                return cb.conjunction();
            String like = "%" + keyword.toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("productName")), like),
                    cb.like(cb.lower(root.get("externalCode")), like),
                    cb.like(cb.lower(root.get("brand")), like));
        };
    }

    public static Specification<ProductEntity> priceGoe(Integer priceMin) {
        return (root, cq, cb) -> Objects.isNull(priceMin) ? cb.conjunction()
                : cb.greaterThanOrEqualTo(root.get("price"), priceMin);
    }

    public static Specification<ProductEntity> priceLoe(Integer priceMax) {
        return (root, cq, cb) -> Objects.isNull(priceMax) ? cb.conjunction()
                : cb.lessThanOrEqualTo(root.get("price"), priceMax);
    }
}
