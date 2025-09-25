package com.ssafy.wattsup.recommendation.mongo;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;
import com.ssafy.wattsup.recommendation.mongo.PredictionMongoRepository.PredictionDoc;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/dev/mongo")
@RequiredArgsConstructor
@Validated
@Tag(name = "Dev Mongo", description = "개발용 MongoDB 점검 API")
public class DevMongoController {

    private final PredictionMongoRepository predictionMongoRepository;

    /**
     * Swagger에서 device_id(예: dev_5ea6971d)를 입력하면
     * MongoDB 'device_forecasts' 컬렉션에서 해당 디바이스의 문서들을 최신순으로 반환
     */
    @Operation(summary = "[DEV] device_forecasts 조회", description = """
            MongoDB 'device_forecasts' 에서 특정 device_id 문서들을 최신순으로 조회합니다.
            - deviceId: 예) dev_5ea6971d
            - horizonDays: 선택 (예: 30)
            - limit: 반환 최대 건수 (기본 10)
            """)
    @GetMapping("/device-forecasts")
    public ResponseEntity<ApiResponse<List<ForecastDoc>>> getDeviceForecasts(
            @Parameter(description = "Mongo 문서의 device_id (예: dev_5ea6971d)", required = true) @RequestParam("deviceId") String deviceIdRaw,
            @Parameter(description = "예측 기간(일). 선택값 (예: 30)") @RequestParam(value = "horizonDays", required = false) Integer horizonDays,
            @Parameter(description = "반환 최대 건수 (최신순)", example = "10") @RequestParam(value = "limit", required = false, defaultValue = "10") @Min(1) int limit) {

        List<PredictionDoc> docs = predictionMongoRepository
                .findDeviceForecasts(deviceIdRaw, horizonDays, limit);

        // FE 요구사항: 원본 필드명 유지(ForecastDoc)로 매핑
        List<ForecastDoc> payload = docs.stream()
                .map(d -> new ForecastDoc(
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
                        d.days()))
                .toList();

        return ApiResponse.okEntity(payload);
    }
}
