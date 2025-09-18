package com.ssafy.wattsup.report.dto.response;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DeviceReportDto {
    private Long deviceId;
    private String deviceName;
    private String modelName;
    private String manufacturer;
    private List<DailyReportDto> daily;
    private double totalWh;
}
