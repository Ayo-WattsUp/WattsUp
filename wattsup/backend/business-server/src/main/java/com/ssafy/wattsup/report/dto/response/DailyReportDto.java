package com.ssafy.wattsup.report.dto.response;

import java.time.LocalDate;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DailyReportDto {
    private LocalDate date;
    private double energyWh;
    private String source; // measured, estimated, mixed, none
}
