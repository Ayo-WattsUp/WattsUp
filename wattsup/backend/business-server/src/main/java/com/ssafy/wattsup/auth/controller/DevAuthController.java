package com.ssafy.wattsup.auth.controller;

import java.util.Map;

import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.CookieHelper;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.service.UserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * 로컬/개발 환경에서만 사용하는 임시 로그인 엔드포인트
 * - Swagger에서 테스트하기 쉽도록 항상 200 + JSON으로 응답
 * - setCookie=true : JWT를 HttpOnly 쿠키에 심고 {"cookieSet": true, "userId": ...}
 * - setCookie=false : {"token": "<JWT>", "userId": ...}
 */
@RestController
@RequestMapping("/dev/auth")
@RequiredArgsConstructor
@Tag(name = "Dev Users", description = "개발 사용자 API")
// @Profile({ "local", "dev" }) // 로컬/개발 프로파일에서만 활성화
public class DevAuthController {

    private final TokenIssuer tokenIssuer;
    private final UserService userService;
    private final CookieHelper cookieHelper;

    @Operation(summary = "로컬/개발 로그인 (항상 200 + JSON 응답)")
    @GetMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, Object>>> devLogin(
            @Parameter(description = "더미 사용자 ID", required = true) @RequestParam(name = "userId") Long userId,
            @Parameter(description = "JWT 쿠키로 심을지 여부", required = true) @RequestParam(name = "setCookie", defaultValue = "true") boolean setCookie,
            HttpServletResponse res) {

        UserEntity user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("user not found: " + userId));

        String jwt = tokenIssuer.issue(user.getUserId(), user.getEmail());

        if (setCookie) {
            // 쿠키에 JWT 설정
            cookieHelper.setAuthCookie(res, jwt);
            // 항상 200 + JSON
            return ApiResponse.okEntity(Map.of(
                    "cookieSet", true,
                    "userId", user.getUserId()));
        } else {
            // 쿠키 대신 토큰 본문 반환 → Swagger Authorize에 붙여넣어 사용
            return ApiResponse.okEntity(Map.of(
                    "token", jwt,
                    "userId", user.getUserId()));
        }
    }
}
