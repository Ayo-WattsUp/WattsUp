package com.ssafy.wattsup.report.service.impl;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.ssafy.wattsup.common.util.KstDateUtils;
import com.ssafy.wattsup.device.entity.DeviceEntity;
import com.ssafy.wattsup.device.repository.DeviceRepository;
import com.ssafy.wattsup.report.dto.response.DeviceReportDto;
import com.ssafy.wattsup.report.dto.response.RangeDto;
import com.ssafy.wattsup.report.dto.response.ReportResponseDto;
import com.ssafy.wattsup.report.dto.response.SummaryDto;
import com.ssafy.wattsup.report.repository.EnergyMongoRepository;
import com.ssafy.wattsup.report.service.ReportService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReportServiceImpl implements ReportService {

    private final DeviceRepository deviceRepository;
    private final EnergyMongoRepository energyMongoRepository;

    @Override
    public ReportResponseDto generateWeeklyReport(Long userId) {
        LocalDate today = LocalDate.now(KstDateUtils.KST);
        LocalDate from = today.minusDays(7);
        LocalDate to = today.minusDays(1);
        return generateReport(userId, from, to);
    }

    @Override
    public ReportResponseDto generateMonthlyReport(Long userId) {
        LocalDate today = LocalDate.now(KstDateUtils.KST);
        LocalDate from = today.minusDays(30);
        LocalDate to = today.minusDays(1);
        return generateReport(userId, from, to);
    }

    private ReportResponseDto generateReport(Long userId, LocalDate from, LocalDate to) {
        List<DeviceEntity> devices = deviceRepository.findByUserIdWithProduct(userId);
        List<DeviceReportDto> deviceReports = new ArrayList<>();

        // TODO: Mongo Aggregation, Estimation 로직 구현
        // for (DeviceEntity d : devices) { ... }

        return ReportResponseDto.builder()
                .userId(userId)
                .range(new RangeDto(from.toString(), to.toString(),
                        (int) (to.toEpochDay() - from.toEpochDay() + 1), 0))
                .timezone("Asia/Seoul")
                .devices(deviceReports)
                .summary(new SummaryDto(0, devices.size(),
                        (int) (to.toEpochDay() - from.toEpochDay() + 1), 0))
                .build();
    }
}