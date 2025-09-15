package com.ssafy.wattsup.product.service;

import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.product.dto.request.ProductListRequest;
import com.ssafy.wattsup.product.dto.response.ProductDetailDto;
import com.ssafy.wattsup.product.dto.response.ProductListItemDto;

public interface ProductService {
    PageResponse<ProductListItemDto> list(ProductListRequest req);

    ProductDetailDto getById(Long productId);
}
