// ReportController.java
package com.ssafy.wattsup.report.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.report.dto.response.ReportResponseDto;
import com.ssafy.wattsup.report.service.ReportService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
@Validated
@Tag(name = "Reports", description = "전력 사용 리포트 API")
public class ReportController {

    private final ReportService reportService;

    @Operation(summary = "전력 사용 리포트 조회", description = """
            어제 기준 days일 범위의 전력 사용 리포트를 반환합니다.
            - timezone: Asia/Seoul
            - range.to = 어제
            - range.from = 어제 - (days - 1)
            """)
    @PostMapping
    public ResponseEntity<ReportResponseDto> getReport(
            @Parameter(description = "조회 일수(어제 포함 days일), 1 이상", required = true, example = "7") @RequestParam("days") @Min(1) int days) {

        Long userId = SecurityUtils.getCurrentUserIdOrThrow();
        return ResponseEntity.ok(reportService.generateReport(userId, days));
    }
}
