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
    public ReportResponseDto generateReport(Long userId, int days) {
        // 유효성: days >= 1 (컨트롤러 @Min(1)로도 보장되지만 방어적으로 한 번 더 고려 가능)
        LocalDate today = LocalDate.now(KstDateUtils.KST);
        LocalDate to = today.minusDays(1); // 어제
        LocalDate from = to.minusDays(days - 1); // 어제 - (days - 1)

        return generateReportRange(userId, from, to);
    }

    /** 기존 private generateReport(from,to) 를 유지/확장 */
    private ReportResponseDto generateReportRange(Long userId, LocalDate from, LocalDate to) {
        List<DeviceEntity> devices = deviceRepository.findByUserIdWithProduct(userId);
        List<DeviceReportDto> deviceReports = new ArrayList<>();

        // TODO: Mongo Aggregation & 추정 로직 (일 단위 루프)
        // for (DeviceEntity d : devices) {
        // DeviceReportDto deviceReport = buildDeviceReportForRange(userId, d, from,
        // to);
        // deviceReports.add(deviceReport);
        // }

        int daysRequested = (int) (to.toEpochDay() - from.toEpochDay() + 1);
        int daysAvailable = 0; // TODO: 실제 수집/추정 데이터를 바탕으로 계산

        double totalWhAllDevices = 0.0; // TODO: deviceReports 합산

        return ReportResponseDto.builder()
                .userId(userId)
                .range(new RangeDto(from.toString(), to.toString(), daysRequested, daysAvailable))
                .timezone("Asia/Seoul")
                .devices(deviceReports)
                .summary(new SummaryDto(totalWhAllDevices, devices.size(), daysRequested, daysAvailable))
                .build();
    }
}
