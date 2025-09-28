package com.ssafy.wattsup.device.service;

import java.util.List;

import com.ssafy.wattsup.device.dto.request.DeviceUpdateRequestDto;
import com.ssafy.wattsup.device.dto.response.DeviceResponseDto;

public interface DeviceService {
    List<DeviceResponseDto> getDevicesByUserId(Long userId);
    DeviceResponseDto getDeviceByDeviceIdAndUserId(Long deviceId, Long userId);
    DeviceResponseDto updateDevice(Long deviceId, Long userId, DeviceUpdateRequestDto requestDto);
}