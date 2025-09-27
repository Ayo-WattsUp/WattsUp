package com.ssafy.wattsup.forecast.service.impl;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.forecast.service.ForecastService;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository.PredictionDoc;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ForecastServiceImpl implements ForecastService {

    private final UserRepository userRepository;
    private final PredictionMongoRepository predictionMongoRepository;

    @Override
    public List<ForecastDoc> getForecastsByLocationId(Long userId, String locationId) {
        // 1) userId로 userId 조회
        Optional<UserEntity> userOpt;
        if(locationId == null || locationId.isEmpty()) {
            userOpt = userRepository.findByUserId(userId);
        }else {
            userOpt = userRepository.findByLocationId(locationId);
        }
        if (userOpt.isEmpty()) {
            throw new ApiException(ErrorCode.USER_NOT_FOUND, "userId 혹은 houseId에 해당하는 사용자가 없습니다.");
        }
        UserEntity user = userOpt.get();

        // 2) locationId로 device_forecasts 조회
        List<PredictionDoc> docs = predictionMongoRepository.findForecastsByUserId(user.getLocationId());

        // 3) ForecastDoc으로 매핑하여 반환
        return docs.stream()
                .map(this::mapForecast)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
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