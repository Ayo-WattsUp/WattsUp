package com.ssafy.wattsup.recommendation.ai;

import java.net.URI;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.recommendation.dto.request.AiRecommendationRequest;
import com.ssafy.wattsup.recommendation.dto.response.AiRecommendationResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * AI 서버 통신 클라이언트
 * - 베이스 URL은 설정에서 받고, 경로 "/recommendations/run" 은 코드에서 붙임
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiRecommendationClient {

    private final RestTemplate restTemplate;

    @Value("${ai.recommend.url}")
    private String aiRecommendUrl;

    private static final String RUN_PATH_SEGMENT_1 = "recommendations";
    private static final String RUN_PATH_SEGMENT_2 = "run";

    public AiRecommendationResponse requestCandidate(Long userId, Long deviceId, ProductCategory category) {
        try {
            // 1) 요청 바디
            String deviceType = toDeviceType(category);
            AiRecommendationRequest body = new AiRecommendationRequest(userId, deviceId, deviceType);

            // 2) URL 조립 (슬래시 중복 방지: pathSegment 사용)
            URI uri = UriComponentsBuilder
                    .fromHttpUrl(aiRecommendUrl) // 예: http://ai-server:8000
                    .pathSegment(RUN_PATH_SEGMENT_1, RUN_PATH_SEGMENT_2) // -> /recommendations/run
                    .build(true)
                    .toUri();

            // 3) 헤더/요청
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<AiRecommendationRequest> entity = new HttpEntity<>(body, headers);

            // 4) 호출
            ResponseEntity<AiRecommendationResponse> resp = restTemplate.exchange(uri, HttpMethod.POST, entity,
                    AiRecommendationResponse.class);

            if (!resp.getStatusCode().is2xxSuccessful() || resp.getBody() == null) {
                throw new ApiException(ErrorCode.RECOMMENDATION_FAILED, "AI 서버 응답이 비정상입니다.");
            }
            return resp.getBody();

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            log.warn("AI 서버 요청 실패: {}", e.getMessage());
            throw new ApiException(ErrorCode.RECOMMENDATION_FAILED, "AI server request failed: " + e.getMessage());
        }
    }

    private String toDeviceType(ProductCategory category) {
        if (category == null)
            return "other";
        return switch (category) {
            case AIRCON -> "aircon";
            case FRIDGE -> "fridge";
            case TV -> "tv";
            case WASHER -> "washer";
            default -> "other";
        };
    }
}
