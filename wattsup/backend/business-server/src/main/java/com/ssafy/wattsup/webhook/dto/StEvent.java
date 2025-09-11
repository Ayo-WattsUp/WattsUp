package com.ssafy.wattsup.webhook.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StEvent {
    private String eventType; // "DEVICE_EVENT"
    private DeviceEvent deviceEvent;
}