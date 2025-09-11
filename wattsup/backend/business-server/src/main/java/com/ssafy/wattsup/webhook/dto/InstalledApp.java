package com.ssafy.wattsup.webhook.dto;

import lombok.*;

import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstalledApp {
    private String installedAppId;
    private String locationId;
    private Map<String, Object> config; // 사용자 구성(선택 디바이스 등)
}
