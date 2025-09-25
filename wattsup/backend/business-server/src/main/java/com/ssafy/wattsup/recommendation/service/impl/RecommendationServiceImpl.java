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
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository.PredictionDoc;
import com.ssafy.wattsup.recommendation.repository.RecommendationRepository;
import com.ssafy.wattsup.recommendation.service.RecommendationService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 추천 서비스
 * 1) 소유권/카테고리 확인
 * 2) AI 후보 요청 (POST /recommendations/run)
 * 3) RDB 저장(항상 INSERT)
 * 4) 내 기기 예측 조회(Mongo)
 * 5) 후보 제품 예측 조회(Mongo)
 * 6) 응답 조립(recId 포함)
 */
@Slf4j
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    private final DeviceRepository deviceRepository;
    private final ProductRepository productRepository;
    private final AiRecommendationClient aiClient;
    private final PredictionMongoRepository predictionMongoRepository;
    private final RecommendationRepository recommendationRepository;

    private static final int HORIZON_DAYS = 30;

    @Override
    @Transactional
    public RecommendationResponse getRecommendation(Long userId, Long deviceId) {
        if (userId == null || deviceId == null) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "userId/deviceId 누락");
        }

        // 1) 소유권 + 카테고리 확인
        ProductCategory category = deviceRepository.findCategoryByDeviceAndUser(deviceId, userId);
        if (category == null) {
            boolean owns = deviceRepository.existsByDeviceIdAndUserId(deviceId, userId);
            if (!owns) {
                throw new ApiException(ErrorCode.FORBIDDEN, "해당 기기에 접근 권한이 없습니다.");
            }
            log.warn("기기 {} 의 카테고리를 찾지 못했습니다. (product 미연결)", deviceId);
        }

        // 2) BE → AI: 후보 요청(단일)
        Long chosenProductId;
        Double score;
        String rationale;

        try {
            var ai = aiClient.requestCandidate(userId, deviceId, category);
            String aiProductIdStr = ai.productId(); // AI 명세: string
            score = ai.score();
            rationale = ai.rationale();

            try {
                if (aiProductIdStr == null || aiProductIdStr.isBlank()) {
                    throw new IllegalArgumentException("AI productId is empty");
                }
                // BE 내부 PK(Long)로 변환 시도 (숫자 문자열을 기대)
                chosenProductId = Long.parseLong(aiProductIdStr);
            } catch (Exception parseEx) {
                // 외부코드 포맷(예: "product_001")일 수 있으므로 Fallback 처리
                Optional<ProductEntity> fallback = (category != null)
                        ? productRepository.findTopByCategoryOrderByProductIdAsc(category)
                        : productRepository.findTopByOrderByProductIdAsc();

                if (fallback.isEmpty()) {
                    throw new ApiException(ErrorCode.RECOMMENDATION_FAILED,
                            "AI/Fallback 모두 실패: 추천 가능한 제품이 없습니다.");
                }
                ProductEntity e = fallback.get();
                chosenProductId = e.getProductId();
                score = null;
                rationale = "AI 서버 productId 파싱 실패로 기본 제품을 추천합니다.";
                log.warn("AI productId 파싱 실패(productId='{}'), fallback productId={}", aiProductIdStr, chosenProductId);
            }
        } catch (ApiException aiEx) {
            // AI 호출 자체 실패 시 Fallback
            Optional<ProductEntity> fallback = (category != null)
                    ? productRepository.findTopByCategoryOrderByProductIdAsc(category)
                    : productRepository.findTopByOrderByProductIdAsc();

            if (fallback.isEmpty()) {
                throw new ApiException(ErrorCode.RECOMMENDATION_FAILED, "AI/Fallback 모두 실패: 추천 가능한 제품이 없습니다.");
            }
            ProductEntity e = fallback.get();
            chosenProductId = e.getProductId();
            score = null;
            rationale = "AI 서버 장애로 기본 제품을 추천합니다.";
            log.warn("AI 서버 요청 실패, fallback productId={}", chosenProductId, aiEx);
        }

        // 3) ✅ 항상 INSERT: 새 추천 저장 → 생성된 recId 확보
        RecommendationEntity saved = saveNewRecommendation(userId, deviceId, chosenProductId, score, rationale);
        Long recId = saved.getRecId();

        // 4) Mongo: 내 기기 예측 조회
        Optional<PredictionDoc> myDevicePredOpt = predictionMongoRepository.findLatestDeviceForecast(deviceId,
                HORIZON_DAYS);

        // 5) Mongo: 후보 제품 예측 조회
        Optional<PredictionDoc> productPredOpt = predictionMongoRepository.findLatestProductForecast(chosenProductId,
                HORIZON_DAYS);

        ForecastDoc myDeviceDoc = myDevicePredOpt.map(this::mapForecast).orElse(null);
        ForecastDoc recoDoc = productPredOpt.map(this::mapForecast).orElse(null);

        // 6) 응답 조립
        RecommendationResult recommendation = new RecommendationResult(recId, chosenProductId, score, rationale);
        ForecastResponse forecast = new ForecastResponse(myDeviceDoc, recoDoc);

        return new RecommendationResponse(recommendation, forecast);
    }

    /** upsert 대신 항상 새 레코드 INSERT 후 저장 엔티티 반환 */
    @Transactional
    protected RecommendationEntity saveNewRecommendation(
            Long userId, Long deviceId, Long productId, Double score, String rationale) {
        RecommendationEntity rec = RecommendationEntity.builder()
                .userId(userId)
                .deviceId(deviceId)
                .productId(productId)
                .score(score)
                .rationale(rationale)
                .build();
        return recommendationRepository.save(rec);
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
