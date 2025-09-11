package com.ssafy.wattsup.webhook.dto;


import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConfirmationData { private String appId; private String challenge; }
