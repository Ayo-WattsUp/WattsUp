package com.ssafy.wattsup.auth.service;

public interface TokenIssuer {
    String issue(Long userId);

    Long verifyAndGetUserId(String token);
}
