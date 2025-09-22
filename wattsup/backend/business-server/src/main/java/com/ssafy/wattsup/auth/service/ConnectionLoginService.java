package com.ssafy.wattsup.auth.service;

public interface ConnectionLoginService {
    /**
     * connectionCode로 사용자 인증 후 AccessToken 발급(30일)
     * 
     * @param connectionCode 사용자 연결 코드
     * @return accessToken (Bearer JWT)
     */
    String loginWithConnectionCode(String connectionCode);
}
