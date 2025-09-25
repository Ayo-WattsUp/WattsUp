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

    @Schema(description = "변경할 기기 연식")
    private String releaseYear;
}