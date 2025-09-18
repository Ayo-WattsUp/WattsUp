package com.ssafy.wattsup.report.repository;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class EnergyAggregationResult {
    private double measuredWh;
    private long onSeconds;
    private double avgOnPowerW;
    private boolean hasGaps;
}
