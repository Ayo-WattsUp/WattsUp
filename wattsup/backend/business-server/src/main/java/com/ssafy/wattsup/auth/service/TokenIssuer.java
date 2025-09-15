// JWT 발급/검증 & 인증 필터
package com.ssafy.wattsup.auth.service;

public interface TokenIssuer {
    String issue(Long userId, String email);

    Long verifyAndGetUserId(String token);
}
