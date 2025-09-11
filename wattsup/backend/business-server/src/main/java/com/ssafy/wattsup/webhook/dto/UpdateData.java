package com.ssafy.wattsup.webhook.dto;


import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateData {
    private InstalledApp installedApp;
    private AuthToken authToken;
}
