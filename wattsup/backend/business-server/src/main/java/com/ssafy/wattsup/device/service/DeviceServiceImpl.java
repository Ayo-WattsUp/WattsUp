package com.ssafy.wattsup.device.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.device.dto.response.DeviceResponseDto;
import com.ssafy.wattsup.device.repository.DeviceRepository;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DeviceServiceImpl implements DeviceService {

    private final DeviceRepository deviceRepository;

    @Override
    public List<DeviceResponseDto> getDevicesByUserId(Long userId) {
        return deviceRepository.findByUserIdWithProduct(userId).stream()
                .map(DeviceResponseDto::from)
                .collect(Collectors.toList());
    }

    @Override
    public DeviceResponseDto getDeviceByDeviceIdAndUserId(Long deviceId, Long userId) {
        return deviceRepository.findByDeviceIdAndUserId(deviceId, userId)
                .map(DeviceResponseDto::from)
                .orElseThrow(() -> new ApiException(ErrorCode.DEVICE_NOT_FOUND, "디바이스를 찾을 수 없습니다."));
    }
}