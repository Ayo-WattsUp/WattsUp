package com.ssafy.wattsup.report.service;

import com.ssafy.wattsup.report.dto.response.ReportResponseDto;

public interface ReportService {
    ReportResponseDto generateWeeklyReport(Long userId);

    ReportResponseDto generateMonthlyReport(Long userId);
}
