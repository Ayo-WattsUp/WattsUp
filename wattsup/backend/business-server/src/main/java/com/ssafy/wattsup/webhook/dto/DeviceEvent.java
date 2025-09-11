package com.ssafy.wattsup.webhook.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class DeviceEvent {
    private String deviceId;
    private String componentId;   // "main"
    private String capability;    // "powerMeter" 등
    private String attribute;     // "power" 등
    private Object value;         // number | object
    private String unit;          // "W", "kWh" 등
    private String stateChange;   // "true"/"false"
    private String eventId;
}
