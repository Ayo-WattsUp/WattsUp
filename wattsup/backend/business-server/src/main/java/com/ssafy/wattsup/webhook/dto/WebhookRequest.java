package com.ssafy.wattsup.webhook.dto;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WebhookRequest {
    private String lifecycle;
    private ConfirmationData confirmationData;
    private InstallData installData;
    private UpdateData updateData;
    private EventData eventData;
}