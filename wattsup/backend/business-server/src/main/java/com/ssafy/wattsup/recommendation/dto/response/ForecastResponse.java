package com.ssafy.wattsup.recommendation.dto.response;

/** 최종 응답 중 예측(내 기기/추천 제품) */
public record ForecastResponse(
        ForecastDoc myDevice,
        ForecastDoc recommendedProduct) {
}
