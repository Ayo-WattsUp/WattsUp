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
public class ReportResponseDto {
    private Long userId;
    private RangeDto range;
    private String timezone;
    private List<DeviceReportDto> devices;
    private SummaryDto summary;
}
