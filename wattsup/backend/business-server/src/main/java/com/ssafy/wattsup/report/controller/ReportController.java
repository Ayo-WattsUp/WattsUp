package com.ssafy.wattsup.report.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.util.SecurityUtil;
import com.ssafy.wattsup.report.dto.response.ReportResponseDto;
import com.ssafy.wattsup.report.service.ReportService;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Tag(name = "Reports", description = "주간/월간 리포트 API")
public class ReportController {

    private final ReportService reportService;

    @PostMapping("/weekly")
    public ResponseEntity<ReportResponseDto> getWeeklyReport() {
        Long userId = SecurityUtil.getCurrentUserIdOrThrow();
        return ResponseEntity.ok(reportService.generateWeeklyReport(userId));
    }

    @PostMapping("/monthly")
    public ResponseEntity<ReportResponseDto> getMonthlyReport() {
        Long userId = SecurityUtil.getCurrentUserIdOrThrow();
        return ResponseEntity.ok(reportService.generateMonthlyReport(userId));
    }

}
