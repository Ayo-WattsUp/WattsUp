package com.ssafy.wattsup.product.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.product.entity.ProductEntity;

public interface ProductRepository extends JpaRepository<ProductEntity, Long>, JpaSpecificationExecutor<ProductEntity> {

    // 모의 추천 모드에서 전체 제품 중 첫 번째를 뽑아오기
    Optional<ProductEntity> findTopByOrderByProductIdAsc();

    // 모의 추천 모드에서 특정 카테고리 제품 중 첫 번째를 뽑아오기
    Optional<ProductEntity> findTopByCategoryOrderByProductIdAsc(ProductCategory category);
}
