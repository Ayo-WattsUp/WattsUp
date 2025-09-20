package com.ssafy.wattsup.recommendation.engine;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.product.repository.ProductRepository;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AiRecommendClient {

    private final RestClient restClient;
    private final ProductRepository productRepository; // 🔹 모의 모드에서 DB 조회용

    @Value("${ai.recommend.base-url:http://localhost:9000}")
    private String baseUrl;

    @Value("${ai.recommend.timeout-seconds:5}")
    private int timeoutSeconds; // RestClient 타임아웃은 구성 클래스에서 설정 권장(OkHttp/WebClient 등)

    @Value("${ai.recommend.mock.enabled:false}")
    private boolean mockEnabled;

    @Value("${ai.recommend.mock.category:}")
    private String mockCategory; // 선택: AIRCON|FRIDGE|TV|WASHER|OTHER

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AiRecommendRequest {
        private Long userId;
        private Long deviceId;
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class AiRecommendResponse {
        private Long productId;
        private String rationale;
    }

    public AiRecommendResponse request(Long userId, Long deviceId) {
        // 1) 모의 모드면 외부 호출 없이 DB에서 임의 제품 하나 선택해서 반환
        if (mockEnabled) {
            Long productId = pickMockProductId();
            String rationale = "[MOCK] 임시 추천 결과 - AI 서버 미연결 환경";
            return new AiRecommendResponse(productId, rationale);
        }

        // 2) 실제 AI 서버 호출
        String url = baseUrl + "/recommend";

        try {
            return restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(new AiRecommendRequest(userId, deviceId))
                    .retrieve()
                    .body(AiRecommendResponse.class);
        } catch (RestClientResponseException e) {
            // 4xx/5xx 포함
            throw new RuntimeException("AI server error: " + e.getRawStatusCode() + " " + e.getResponseBodyAsString(),
                    e);
        } catch (Exception e) {
            throw new RuntimeException("AI server request failed: " + e.getMessage(), e);
        }
    }

    private Long pickMockProductId() {
        // 카테고리 힌트가 있으면 해당 카테고리에서 하나, 없으면 전체에서 하나
        if (mockCategory != null && !mockCategory.isBlank()) {
            try {
                ProductCategory cat = ProductCategory.valueOf(mockCategory.trim().toUpperCase());
                return productRepository.findTopByCategoryOrderByProductIdAsc(cat)
                        .map(ProductEntity::getProductId)
                        .orElseGet(() -> productRepository.findTopByOrderByProductIdAsc()
                                .map(ProductEntity::getProductId)
                                .orElseThrow(() -> new IllegalStateException("products 테이블에 데이터가 없습니다.")));
            } catch (IllegalArgumentException ignore) {
                // 잘못된 카테고리 문자열이면 전체에서 하나
            }
        }
        return productRepository.findTopByOrderByProductIdAsc()
                .map(ProductEntity::getProductId)
                .orElseThrow(() -> new IllegalStateException("products 테이블에 데이터가 없습니다."));
    }
}
