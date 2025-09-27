package com.ssafy.wattsup.forecast.controller;

import java.util.List;

import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.forecast.service.ForecastService;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/forecasts")
@RequiredArgsConstructor
@Validated
@Tag(name = "Forecasts", description = "예측 데이터 조회 API")
public class ForecastController {

    private final ForecastService forecastService;

    @Operation(summary = "특정 사용자의 예측 데이터 조회", description = "locationId(houseId)를 사용하여 MongoDB의 device_forecasts 컬렉션에서 예측 데이터를 조회합니다.")
    @GetMapping
    public ResponseEntity<ApiResponse<List<ForecastDoc>>> getForecastsByLocationId(
            @RequestParam(value = "houseId" , required = false) String houseId
    ) {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        List<ForecastDoc> forecasts = forecastService.getForecastsByLocationId(userId, houseId);
        return ApiResponse.okEntity(forecasts);
    }
}