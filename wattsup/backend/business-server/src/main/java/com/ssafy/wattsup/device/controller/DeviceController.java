package com.ssafy.wattsup.device.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
}