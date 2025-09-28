package com.ssafy.wattsup.device.dto.response;

import java.time.OffsetDateTime;

import com.ssafy.wattsup.device.entity.DeviceEntity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceResponseDto {

    private Long deviceId;
    private Long userId;
    private Long productId;
    private String stDeviceId;
    private String deviceName;
    private String modelName;
    private String manufacturer;
    private String releaseYear;
    private String category;
    private OffsetDateTime createdAt;

    public static DeviceResponseDto from(DeviceEntity entity) {
        return DeviceResponseDto.builder()
                .deviceId(entity.getDeviceId())
                .userId(entity.getUserId())
                .productId(entity.getProductId())
                .stDeviceId(entity.getStDeviceId())
                .deviceName(entity.getDeviceName())
                .modelName(entity.getModelName())
                .manufacturer(entity.getManufacturer())
                .releaseYear(entity.getReleaseYear())
                .category(entity.getCategory())
                .createdAt(entity.getCreatedAt())
                .build();
    }
}