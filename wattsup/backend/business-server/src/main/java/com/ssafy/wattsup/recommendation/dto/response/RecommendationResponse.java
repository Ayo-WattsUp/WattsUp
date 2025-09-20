package com.ssafy.wattsup.recommendation.dto.response;

import java.text.SimpleDateFormat;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.Map;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RecommendationResponse {

    private Long id;
    private Long userId;
    private Long baseDeviceId;

    private Product product;
    private String rationale;
    private String createdAt;

    @Data
    @Builder
    @AllArgsConstructor
    @NoArgsConstructor
    public static class Product {
        private Long id;
        private ProductCategory category;
        private String externalCode;
        private String name;
        private String brand;
        private Integer price;
        private String currency;
        private String releaseDate; // yyyy-MM-dd
        private Double powerWatts;
        private Map<String, Object> specs;
        private String imageUrl;
    }

    public static RecommendationResponse from(RecommendationEntity e, ObjectMapper om) {
        ProductEntity p = e.getRecommendedProduct();

        Map<String, Object> specsMap = null;
        try {
            if (p.getSpecifications() != null) {
                JsonNode node = om.readTree(p.getSpecifications());
                specsMap = om.convertValue(node, Map.class);
            }
        } catch (Exception ignore) {
        }

        return RecommendationResponse.builder()
                .id(e.getRecId())
                .userId(e.getUserId())
                .baseDeviceId(e.getBaseDeviceId())
                .rationale(e.getRationale())
                .createdAt(e.getCreatedAt() == null ? null
                        : e.getCreatedAt().format(DateTimeFormatter.ISO_OFFSET_DATE_TIME))
                .product(Product.builder()
                        .id(p.getProductId())
                        .category(p.getCategory())
                        .externalCode(p.getExternalCode())
                        .name(p.getProductName())
                        .brand(p.getBrand())
                        .price(p.getPrice())
                        .currency(p.getCurrency())
                        .releaseDate(formatYmd(p.getReleaseDate()))
                        .powerWatts(p.getPowerWatts() == null ? null : p.getPowerWatts().doubleValue())
                        .specs(specsMap)
                        .imageUrl(p.getImageUrl())
                        .build())
                .build();
    }

    private static String formatYmd(Date d) {
        if (d == null)
            return null;
        return new SimpleDateFormat("yyyy-MM-dd").format(d);
    }
}
