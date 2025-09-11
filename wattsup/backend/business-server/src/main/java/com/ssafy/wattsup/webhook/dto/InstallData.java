package com.ssafy.wattsup.webhook.dto;

import lombok.*;

import java.util.Map;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstallData {
    private InstalledApp installedApp;
    private AuthToken authToken; // SmartThings에서 전달
    private Map<String, Object> permissions; // 선택적으로 올 수 있음
}
