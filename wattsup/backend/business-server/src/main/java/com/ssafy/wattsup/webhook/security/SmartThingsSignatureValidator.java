package com.ssafy.wattsup.webhook.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;

@Component
public class SmartThingsSignatureValidator {

    public boolean validate(HttpServletRequest request) {
        // 1) Authorization 헤더 파싱
        // 2) canonicalization (request-target, date, digest 등)
        // 3) ST 공개키 조회(패드락/APP_RSA) + 캐싱
        // 4) 서명 검증
        // TODO: 실제 구현
        return true;
    }
}
