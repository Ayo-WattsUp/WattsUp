package com.ssafy.wattsup.recommendation.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class RunRecommendationRequest {
    @NotNull
    @Min(1)
    private Long deviceId;
}
