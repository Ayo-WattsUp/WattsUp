package com.ssafy.wattsup.report.service;

import com.ssafy.wattsup.report.dto.response.ReportResponseDto;

public interface ReportService {
    ReportResponseDto generateReport(Long userId, int days);
}
