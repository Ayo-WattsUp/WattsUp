package com.ssafy.wattsup.recommendation.service.impl;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.device.repository.DeviceRepository;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.product.entity.ProductCategory;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.product.repository.ProductRepository;
import com.ssafy.wattsup.recommendation.ai.AiRecommendationClient;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;
import com.ssafy.wattsup.recommendation.dto.response.ForecastResponse;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResult;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository.PredictionDoc;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 추천 서비스
 * 1) 소유권/카테고리 확인 → 2) AI 후보 요청 → 3) 내 기기 예측 조회 → 4) 후보 제품 예측 조회 → 5) 응답 조립
 */
@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class RecommendationServiceImpl implements com.ssafy.wattsup.recommendation.service.RecommendationService {

    private final DeviceRepository deviceRepository;
    private final ProductRepository productRepository;
    private final AiRecommendationClient aiClient;
    private final PredictionMongoRepository predictionMongoRepository;

    private static final int HORIZON_DAYS = 30;

    @Override
    public RecommendationResponse getRecommendation(Long userId, Long deviceId) {
        if (userId == null || deviceId == null) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "userId/deviceId 누락");
        }

        // 1) 소유권 + 카테고리 확인
        ProductCategory category = deviceRepository.findCategoryByDeviceAndUser(deviceId, userId);
        if (category == null) {
            boolean owns = deviceRepository.existsByDeviceIdAndUserId(deviceId, userId);
            if (!owns)
                throw new ApiException(ErrorCode.FORBIDDEN, "해당 기기에 접근 권한이 없습니다.");
            log.warn("기기 {} 의 카테고리를 찾지 못했습니다. (product 미연결)", deviceId);
        }

        // 2) BE → AI: 후보 요청(단일)
        Long chosenProductId;
        Double aiScore;
        String rationale;

        try {
            var ai = aiClient.requestCandidate(userId, deviceId, category);
            chosenProductId = ai.productId();
            aiScore = ai.score();
            rationale = ai.rationale();
            if (chosenProductId == null) {
                throw new ApiException(ErrorCode.RECOMMENDATION_FAILED, "AI 서버가 유효한 productId를 반환하지 않았습니다.");
            }
        } catch (ApiException aiEx) {
            // Fallback: 카테고리 내 첫 제품 → 없으면 전체 첫 제품
            Optional<ProductEntity> fallback = (category != null)
                    ? productRepository.findTopByCategoryOrderByProductIdAsc(category)
                    : productRepository.findTopByOrderByProductIdAsc();

            if (fallback.isEmpty()) {
                throw new ApiException(ErrorCode.RECOMMENDATION_FAILED, "AI/Fallback 모두 실패: 추천 가능한 제품이 없습니다.");
            }
            ProductEntity e = fallback.get();
            chosenProductId = e.getProductId();
            aiScore = null;
            rationale = "AI 서버 장애로 기본 제품을 추천합니다.";
        }

        // 3) Mongo: 내 기기 예측 조회
        Optional<PredictionDoc> myDevicePredOpt = predictionMongoRepository.findLatestDeviceForecast(deviceId,
                HORIZON_DAYS);

        // 4) Mongo: 후보 제품 예측 조회
        Optional<PredictionDoc> productPredOpt = predictionMongoRepository.findLatestProductForecast(chosenProductId,
                HORIZON_DAYS);

        ForecastDoc myDeviceDoc = myDevicePredOpt
                .map(this::mapForecast)
                .orElse(null);

        ForecastDoc recoDoc = productPredOpt
                .map(this::mapForecast)
                .orElse(null);

        // 5) 응답 조립 (Mongo 원본 필드 유지)
        RecommendationResult recommendation = new RecommendationResult(chosenProductId, aiScore, rationale);
        ForecastResponse forecast = new ForecastResponse(myDeviceDoc, recoDoc);

        return new RecommendationResponse(recommendation, forecast);
    }

    private ForecastDoc mapForecast(PredictionDoc d) {
        return new ForecastDoc(
                d.device_id(),
                d.productId(),
                d.userId(),
                d.name(),
                d.generated_at(),
                d.model() == null ? null
                        : new ForecastDoc.Model(
                                d.model().name(),
                                d.model().version(),
                                d.model().prediction_length(),
                                d.model().internal_chunk()),
                d.horizon_days(),
                d.start_date(),
                d.end_date(),
                d.days());
    }
}
