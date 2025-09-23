package com.ssafy.wattsup.global.security.oauth;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.service.UserService;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

/**
 * JWT 인증 필터
 * - HttpOnly 쿠키(WATTSUP_AUTH 기본) 또는 Authorization: Bearer <JWT> 헤더에서 토큰을 추출
 * - 유효하면 SecurityContext에 인증 정보 주입
 */
public class JwtAuthenticationFilter implements Filter {

    private final TokenIssuer tokenIssuer;
    private final UserService userService;

    @Value("${security.jwt.cookie-name:WATTSUP_AUTH}")
    private String cookieName;

    public JwtAuthenticationFilter(TokenIssuer tokenIssuer, UserService userService) {
        this.tokenIssuer = tokenIssuer;
        this.userService = userService;
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        try {
            HttpServletRequest req = (HttpServletRequest) request;
            String path = req.getRequestURI();

            // ✅ actuator, swagger 같은 공개 경로는 바로 통과
            if (path.startsWith("/actuator/") ||
                    path.startsWith("/swagger-ui") ||
                    path.startsWith("/v3/api-docs")) {
                chain.doFilter(request, response);
                return;
            }

            // 1) 쿠키에서 토큰 추출
            String token = extractCookie(req, cookieName);

            // 2) 없으면 Authorization: Bearer <token> 시도
            if (token == null) {
                String authz = req.getHeader("Authorization");
                if (authz != null && authz.startsWith("Bearer ")) {
                    token = authz.substring("Bearer ".length()).trim();
                }
            }

            if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                Long userId = null;
                try {
                    userId = tokenIssuer.verifyAndGetUserId(token);
                } catch (Exception ignored) {
                    // 유효하지 않은 토큰은 무시하고 비인증으로 진행
                }

                if (userId != null) {
                    Optional<UserEntity> userOpt = userService.findById(userId);
                    if (userOpt.isPresent()) {
                        UserEntity u = userOpt.get();

                        // principal은 필요한 최소 정보(userId/email)만 담아 전달
                        Map<String, Object> principal = Map.of(
                                "userId", u.getUserId(),
                                "locationId", u.getLocationId());

                        var authorities = List.of(new SimpleGrantedAuthority("ROLE_USER"));
                        var authentication = new UsernamePasswordAuthenticationToken(
                                principal, // principal
                                token, // credentials (원하면 null로도 가능)
                                authorities // 권한
                        );

                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    }
                }
            }
        } catch (Exception ignore) {
            // 어떤 예외가 나더라도 인증 없이 계속 진행 (전역 예외로 올리지 않음)
        }

        chain.doFilter(request, response);
    }

    private String extractCookie(HttpServletRequest req, String name) {
        Cookie[] cookies = req.getCookies();
        if (cookies == null)
            return null;
        for (Cookie c : cookies) {
            if (name.equals(c.getName()))
                return c.getValue();
        }
        return null;
    }
}
