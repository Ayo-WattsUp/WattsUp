package com.ssafy.wattsup.integration.smartthings.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Data;

/**
 * SmartThings OAuth 토큰 엔드포인트 응답
 */
@Data
public class SmartThingsTokenResponse {

    @JsonProperty("access_token")
    private String accessToken;

    @JsonProperty("token_type")
    private String tokenType; // 보통 Bearer

    @JsonProperty("expires_in")
    private Long expiresIn; // 초 단위

    @JsonProperty("refresh_token")
    private String refreshToken;
}
