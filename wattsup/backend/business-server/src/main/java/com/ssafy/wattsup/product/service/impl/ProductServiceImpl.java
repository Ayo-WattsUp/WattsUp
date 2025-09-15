package com.ssafy.wattsup.product.service.impl;

import static com.ssafy.wattsup.product.repository.ProductSpecs.*;

import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.product.dto.request.ProductListRequest;
import com.ssafy.wattsup.product.dto.response.ProductDetailDto;
import com.ssafy.wattsup.product.dto.response.ProductListItemDto;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.product.repository.ProductRepository;
import com.ssafy.wattsup.product.service.ProductService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

        private final ProductRepository productRepository;

        @Override
        public PageResponse<ProductListItemDto> list(ProductListRequest req) {
                int page = req.getPage() == null ? 0 : Math.max(req.getPage(), 0);
                int size = req.getSize() == null ? 20 : Math.min(Math.max(req.getSize(), 1), 100);

                // ⚠ Hibernate 6 에서는 nullsLast()/nullsFirst()가 Criteria 기반 페이징에 미지원
                Sort sort = switch (req.getSort() == null ? "newest" : req.getSort()) {
                        case "priceAsc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("productId"));
                        case "priceDesc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("productId"));
                        default -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("productId"));
                };

                Pageable pageable = PageRequest.of(page, size, sort);

                Specification<ProductEntity> spec = Specification.where(categoryEq(req.getCategory()))
                                .and(brandEq(req.getBrand()))
                                .and(keywordLike(req.getKeyword()))
                                .and(priceGoe(req.getPriceMin()))
                                .and(priceLoe(req.getPriceMax()));

                Page<ProductEntity> p = productRepository.findAll(spec, pageable);

                Page<ProductListItemDto> mapped = p.map(e -> ProductListItemDto.builder()
                                .productId(e.getProductId())
                                .category(e.getCategory())
                                .externalCode(e.getExternalCode())
                                .productName(e.getProductName())
                                .brand(e.getBrand())
                                .price(e.getPrice())
                                .currency(e.getCurrency())
                                .releaseDate(e.getReleaseDate())
                                .powerWatts(e.getPowerWatts())
                                .imageUrl(e.getImageUrl())
                                .build());

                return PageResponse.of(mapped);
        }

        @Override
        public ProductDetailDto getById(Long productId) {
                ProductEntity e = productRepository.findById(productId)
                                .orElseThrow(() -> new IllegalArgumentException("product not found: " + productId));

                return ProductDetailDto.builder()
                                .productId(e.getProductId())
                                .category(e.getCategory())
                                .externalCode(e.getExternalCode())
                                .productName(e.getProductName())
                                .brand(e.getBrand())
                                .price(e.getPrice())
                                .currency(e.getCurrency())
                                .releaseDate(e.getReleaseDate())
                                .powerWatts(e.getPowerWatts())
                                .imageUrl(e.getImageUrl())
                                .specificationsJson(e.getSpecifications())
                                .build();
        }
}
