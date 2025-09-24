package com.ssafy.wattsup.recommendation.service.impl;

import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;
import com.ssafy.wattsup.recommendation.dto.response.ForecastResponse;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResult;
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository.PredictionDoc;
import com.ssafy.wattsup.recommendation.repository.RecommendationRepository;
import com.ssafy.wattsup.recommendation.service.RecommendationQueryService;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class RecommendationQueryServiceImpl implements RecommendationQueryService {

    private final RecommendationRepository recommendationRepository;
    private final PredictionMongoRepository predictionMongoRepository;

    private static final int HORIZON_DAYS = 30;

    @Override
    public RecommendationResponse getSavedRecommendation(Long userId, Long recId) {
        if (userId == null || recId == null) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "userId/recId 누락");
        }

        // 1) RDB: recId로 존재 확인
        RecommendationEntity rec = recommendationRepository.findById(recId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "해당 recId의 추천이 없습니다."));

        // 2) 소유권 확인 (rec.userId == userId)
        if (!rec.getUserId().equals(userId)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "해당 추천에 접근 권한이 없습니다.");
        }

        Long deviceId = rec.getDeviceId();
        Long productId = rec.getProductId();
        Double score = rec.getScore();
        String rationale = rec.getRationale();

        // 3) Mongo: 내 기기 예측 조회
        Optional<PredictionDoc> myDevicePredOpt = predictionMongoRepository.findLatestDeviceForecast(deviceId,
                HORIZON_DAYS);

        // 4) Mongo: 추천 제품 예측 조회
        Optional<PredictionDoc> productPredOpt = predictionMongoRepository.findLatestProductForecast(productId,
                HORIZON_DAYS);

        ForecastDoc myDeviceDoc = myDevicePredOpt.map(this::mapForecast).orElse(null);
        ForecastDoc recoDoc = productPredOpt.map(this::mapForecast).orElse(null);

        // 5) 응답 조립
        RecommendationResult recommendation = new RecommendationResult(rec.getRecId(), productId, score, rationale);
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
