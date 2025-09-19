package com.ssafy.wattsup.recommendation.service.impl;

import java.time.OffsetDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.wattsup.common.response.PageResponse;
import com.ssafy.wattsup.device.repository.DeviceRepository;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.product.entity.ProductEntity;
import com.ssafy.wattsup.product.repository.ProductRepository;
import com.ssafy.wattsup.recommendation.dto.response.RecommendationResponse;
import com.ssafy.wattsup.recommendation.engine.AiRecommendClient;
import com.ssafy.wattsup.recommendation.engine.AiRecommendClient.AiRecommendResponse;
import com.ssafy.wattsup.recommendation.entity.RecommendationEntity;
import com.ssafy.wattsup.recommendation.repository.RecommendationRepository;
import com.ssafy.wattsup.recommendation.service.RecommendationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RecommendationServiceImpl implements RecommendationService {

    private final DeviceRepository deviceRepository;
    private final ProductRepository productRepository;
    private final RecommendationRepository recommendationRepository;
    private final AiRecommendClient aiClient;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional
    public RecommendationResponse run(Long userId, Long deviceId) {
        // 1) 소유권/존재 검증
        boolean owns = deviceRepository.existsByDeviceIdAndUserId(deviceId, userId);
        if (!owns) {
            throw new ApiException(ErrorCode.FORBIDDEN, "해당 deviceId는 사용자 소유가 아닙니다.");
        }

        // 2) AI 서버 호출
        AiRecommendResponse ai = aiClient.request(userId, deviceId);
        if (ai == null || ai.getProductId() == null) {
            throw new ApiException(ErrorCode.INTERNAL_SERVER_ERROR, "AI 서버가 유효한 productId를 반환하지 않았습니다.");
        }

        // 3) 제품 존재 검증
        ProductEntity product = productRepository.findById(ai.getProductId())
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND,
                        "추천된 productId가 존재하지 않습니다. id=" + ai.getProductId()));

        // 4) 기존 추천 있으면 덮어쓰기, 없으면 신규
        RecommendationEntity entity = recommendationRepository
                .findByUserIdAndBaseDeviceId(userId, deviceId)
                .map(existing -> {
                    existing.setRecommendedProduct(product);
                    existing.setRationale(ai.getRationale());
                    existing.setCreatedAt(OffsetDateTime.now()); // 최신화
                    return existing;
                })
                .orElseGet(() -> RecommendationEntity.builder()
                        .userId(userId)
                        .baseDeviceId(deviceId)
                        .recommendedProduct(product)
                        .rationale(ai.getRationale())
                        .build());

        RecommendationEntity saved = recommendationRepository.save(entity);

        // 5) 응답 DTO
        return RecommendationResponse.from(saved, objectMapper);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<RecommendationResponse> listMine(Long userId, Pageable pageable) {
        Page<RecommendationEntity> page = recommendationRepository.findByUserId(userId, pageable);
        return PageResponse.of(page.map(e -> RecommendationResponse.from(e, objectMapper)));
    }

    @Override
    @Transactional(readOnly = true)
    public RecommendationResponse getDetail(Long userId, Long recId) {
        RecommendationEntity e = recommendationRepository.findByRecIdAndUserId(recId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "추천 내역을 찾을 수 없습니다."));
        return RecommendationResponse.from(e, objectMapper);
    }
}
