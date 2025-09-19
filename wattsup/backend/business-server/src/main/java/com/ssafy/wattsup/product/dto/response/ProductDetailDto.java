package com.ssafy.wattsup.product.dto.response;

import java.math.BigDecimal;
import java.util.Date;

import com.ssafy.wattsup.product.entity.ProductCategory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductDetailDto {
    private Long productId;
    private ProductCategory category;
    private String externalCode;
    private String productName;
    private String brand;
    private Integer price;
    private String currency;
    private Date releaseDate;
    private BigDecimal powerWatts;
    private String imageUrl;
    private String specificationsJson;
}
