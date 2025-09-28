package com.ssafy.wattsup.device.controller;

import java.util.List;

import com.ssafy.wattsup.device.dto.request.DeviceUpdateRequestDto;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.device.dto.response.DeviceResponseDto;
import com.ssafy.wattsup.device.service.DeviceService;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/devices")
@RequiredArgsConstructor
@Tag(name = "Devices", description = "기기 관리 API")
public class DeviceController {

    private final DeviceService deviceService;

    @GetMapping
    @Operation(summary = "내 기기 목록 조회")
    public ResponseEntity<ApiResponse<List<DeviceResponseDto>>> getMyDevices() {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        List<DeviceResponseDto> devices = deviceService.getDevicesByUserId(userId);
        return ApiResponse.okEntity(devices);
    }

    @GetMapping("/{deviceId}")
    @Operation(summary = "특정 기기 상세 조회")
    public ResponseEntity<ApiResponse<DeviceResponseDto>> getDeviceDetails(
            @PathVariable Long deviceId) {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        DeviceResponseDto device = deviceService.getDeviceByDeviceIdAndUserId(deviceId, userId);
        return ApiResponse.okEntity(device);
    }

    @PatchMapping("/{deviceId}")
    @Operation(summary = "특정 기기 정보 수정", description = "요청된 필드만 업데이트합니다.")
    public ResponseEntity<ApiResponse<DeviceResponseDto>> updateDevice(
            @PathVariable Long deviceId,
            @Valid @RequestBody DeviceUpdateRequestDto requestDto) {
        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        DeviceResponseDto updatedDevice = deviceService.updateDevice(deviceId, userId, requestDto);
        return ApiResponse.okEntity(updatedDevice);
    }
}