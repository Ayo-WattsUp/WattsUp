package com.ssafy.wattsup.integration.smartthings.service;

import com.ssafy.wattsup.integration.smartthings.dto.response.SmartThingsTokenResponse;

public interface SmartThingsOAuthService {
    SmartThingsTokenResponse exchangeCode(String code);
}
