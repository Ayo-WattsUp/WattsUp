package com.ssafy.wattsup.report.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RangeDto {
    private String from;
    private String to;
    private int daysRequested;
    private int daysAvailable;
}
