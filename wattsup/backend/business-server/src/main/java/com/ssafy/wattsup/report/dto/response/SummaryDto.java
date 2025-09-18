package com.ssafy.wattsup.report.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SummaryDto {
    private double totalWh;
    private int deviceCount;
    private int daysRequested;
    private int daysAvailable;
}
