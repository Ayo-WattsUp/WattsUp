package com.ssafy.wattsup.recommendation.dto.response;

import java.time.Instant;
import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * MongoDB predictions 문서의 원본 필드명 유지용 DTO
 * FE 요구사항: 필드명을 그대로 전달(device_id, horizon_days 등)
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ForecastDoc(
        String device_id,
        Long productId,
        String userId,
        String name,
        Instant generated_at,
        Model model,
        Integer horizon_days,
        String start_date,
        String end_date,
        Map<String, Double> days) {
    public static record Model(
            String name,
            String version,
            Integer prediction_length,
            Integer internal_chunk) {
    }
}
