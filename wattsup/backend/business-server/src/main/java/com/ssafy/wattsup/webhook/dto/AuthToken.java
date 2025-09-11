package com.ssafy.wattsup.webhook.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuthToken {
    private String accessToken;
    private String refreshToken;
}
