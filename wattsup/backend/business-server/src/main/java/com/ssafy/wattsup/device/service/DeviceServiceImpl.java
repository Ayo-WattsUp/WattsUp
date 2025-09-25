package com.ssafy.wattsup.device.service;

import java.util.List;
import java.util.stream.Collectors;

import com.ssafy.wattsup.device.dto.request.DeviceUpdateRequestDto;
import com.ssafy.wattsup.device.entity.DeviceEntity;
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
                .orElseThrow(() -> new ApiException(ErrorCode.DEVICE_NOT_FOUND, "디바이스를 찾을  수 없습니다."));
    }

    @Override
    @Transactional
    public DeviceResponseDto updateDevice(Long deviceId, Long userId, DeviceUpdateRequestDto requestDto) {
        DeviceEntity deviceEntity = deviceRepository.findByDeviceIdAndUserId(deviceId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.DEVICE_NOT_FOUND, "디바이스를 찾을 수 없거나 수정 권한이 없습니다."));

        if (requestDto.getDeviceName() != null && !requestDto.getDeviceName().isBlank()) {
            deviceEntity.setDeviceName(requestDto.getDeviceName());
        }
        if (requestDto.getModelName() != null && !requestDto.getModelName().isBlank()) {
            deviceEntity.setModelName(requestDto.getModelName());
        }
        if (requestDto.getManufacturer() != null && !requestDto.getManufacturer().isBlank()) {
            deviceEntity.setManufacturer(requestDto.getManufacturer());
        }

        DeviceEntity updatedEntity = deviceRepository.save(deviceEntity);
        return DeviceResponseDto.from(updatedEntity);
    }
}