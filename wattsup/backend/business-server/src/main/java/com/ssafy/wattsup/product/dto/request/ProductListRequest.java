package com.ssafy.wattsup.product.dto.request;

import com.ssafy.wattsup.product.entity.ProductCategory;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
public class ProductListRequest {

    @Schema(description = "검색어(제품명/브랜드/코드 부분일치)")
    private String keyword;

    @Schema(description = "브랜드 정확히 일치(예: Samsung)")
    private String brand;

    @Schema(description = "카테고리", example = "TV", allowableValues = { "AIRCON", "FRIDGE", "TV", "WASHER", "OTHER" })
    private ProductCategory category;

    @Schema(description = "최소 가격")
    private Integer priceMin;

    @Schema(description = "최대 가격")
    private Integer priceMax;

    @Schema(description = "페이지 (0부터 시작)", defaultValue = "0")
    private Integer page = 0;

    @Schema(description = "페이지 크기", defaultValue = "20")
    private Integer size = 20;

    @Schema(description = "정렬 (priceAsc|priceDesc|newest)", defaultValue = "newest")
    private String sort = "newest";
}
