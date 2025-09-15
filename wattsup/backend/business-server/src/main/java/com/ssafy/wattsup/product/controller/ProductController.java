package com.ssafy.wattsup.product.controller;

import org.springdoc.core.annotations.ParameterObject;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.product.dto.request.ProductListRequest;
import com.ssafy.wattsup.product.dto.response.ProductDetailDto;
import com.ssafy.wattsup.product.dto.response.ProductListItemDto;
import com.ssafy.wattsup.product.service.ProductService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
@Tag(name = "Products", description = "제품 카탈로그 API")
public class ProductController {

    private final ProductService productService;

    @Operation(summary = "제품 목록 조회", description = """
            필터:
            - keyword: 제품명/브랜드/코드 부분일치
            - brand: 브랜드 정확히 일치
            - category: AIRCON|FRIDGE|TV|WASHER|OTHER
            - priceMin, priceMax
            - page, size
            - sort: priceAsc | priceDesc | newest(기본)
            """)
    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ProductListItemDto>>> list(@ParameterObject ProductListRequest req) {
        return ApiResponse.okEntity(productService.list(req));
    }

    @Operation(summary = "제품 상세 조회")
    @GetMapping("/{productId}")
    public ResponseEntity<ApiResponse<ProductDetailDto>> get(
            @Parameter(description = "제품 ID", required = true) @PathVariable("productId") Long productId) {
        return ApiResponse.okEntity(productService.getById(productId));
    }
}
