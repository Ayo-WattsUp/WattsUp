package com.ssafy.wattsup.recommendation.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.recommendation.dto.request.AiRecommendationRequest;
import com.ssafy.wattsup.recommendation.dto.response.AiRecommendationResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * AI 서버 통신 클라이언트
 * 요청: { userId, deviceId, deviceType }
 * 응답: { productId, score, rationale }
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AiRecommendationClient {

    private final RestTemplate restTemplate;

    @Value("${ai.recommend.url}")
    private String aiRecommendUrl;

    public AiRecommendationResponse requestCandidate(Long userId, Long deviceId, ProductCategory category) {
        try {
            // BE의 ProductCategory → AI가 요구하는 deviceType(소문자 문자열)로 매핑
            String deviceType = toDeviceType(category); // 아래 private 메서드 신규 추가

            AiRecommendationRequest body = new AiRecommendationRequest(
                    userId,
                    deviceId,
                    deviceType);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<AiRecommendationRequest> entity = new HttpEntity<>(body, headers);

            ResponseEntity<AiRecommendationResponse> resp = restTemplate.exchange(aiRecommendUrl, HttpMethod.POST,
                    entity, AiRecommendationResponse.class);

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

    // enum → 소문자 deviceType 매핑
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
