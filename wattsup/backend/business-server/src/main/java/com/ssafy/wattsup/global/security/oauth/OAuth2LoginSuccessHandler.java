package com.ssafy.wattsup.global.security.oauth;

import java.io.IOException;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.service.UserService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * OAuth2 로그인 성공 시:
 * - AuthorizedClient에서 access/refresh 토큰 추출
 * - 임시 사용자(provision) 생성
 * - JWT 발급하여 HttpOnly 쿠키로 설정
 * - /onboarding 으로 리다이렉트
 */
@Component
@RequiredArgsConstructor
public class OAuth2LoginSuccessHandler implements AuthenticationSuccessHandler {

    private final OAuth2AuthorizedClientService authorizedClientService;
    private final UserService userService;
    private final TokenIssuer tokenIssuer;
    private final CookieHelper cookieHelper;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException {
        if (!(authentication instanceof OAuth2AuthenticationToken oauth)) {
            response.sendRedirect("/");
            return;
        }

        String registrationId = oauth.getAuthorizedClientRegistrationId();
        String principalName = oauth.getName();

        OAuth2AuthorizedClient client = authorizedClientService.loadAuthorizedClient(registrationId, principalName);

        if (client == null || client.getAccessToken() == null) {
            response.sendRedirect("/?error=oauth_client_missing");
            return;
        }

        String accessToken = client.getAccessToken().getTokenValue();
        String refreshToken = client.getRefreshToken() != null ? client.getRefreshToken().getTokenValue() : null;

        // 임시 사용자 생성(이메일/닉네임은 온보딩에서 입력)
        UserEntity user = userService.provisionFromToken(accessToken, refreshToken);

        // JWT 발급 및 HttpOnly 쿠키 설정
        String jwt = tokenIssuer.issue(user.getUserId(), user.getEmail());
        cookieHelper.setAuthCookie(response, jwt);

        // 온보딩 페이지로 이동
        response.sendRedirect("/onboarding");
    }
}
