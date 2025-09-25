package com.ssafy.wattsup.device.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceUpdateRequestDto {

    @Schema(description = "새로운 기기 이름")
    private String deviceName;

    @Schema(description = "새로운 모델명")
    private String modelName;

    @Schema(description = "새로운 제조사명")
    private String manufacturer;
}