package com.ssafy.wattsup.recommendation.engine;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AiRecommendClient {

    private final RestClient restClient;

    @Value("${ai.recommend.base-url:http://localhost:9000}")
    private String baseUrl;

    @Value("${ai.recommend.timeout-seconds:5}")
    private int timeoutSeconds; // RestClient 타임아웃은 구성 클래스에서 설정 권장(OkHttp/WebClient 등)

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
}
