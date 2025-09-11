package com.ssafy.wattsup.webhook.dto;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventData {
    private String authToken;
    private List<StEvent> events;
}
