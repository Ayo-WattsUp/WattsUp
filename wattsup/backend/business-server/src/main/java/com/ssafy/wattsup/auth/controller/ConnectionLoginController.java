package com.ssafy.wattsup.auth.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.auth.dto.request.ConnectionLoginRequest;
import com.ssafy.wattsup.auth.service.ConnectionLoginService;
import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.CookieHelper;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Auth", description = "인증 API")
public class ConnectionLoginController {

    private final ConnectionLoginService connectionLoginService;
    private final CookieHelper cookieHelper;

    @Operation(summary = "connectionCode 로그인 (HttpOnly 쿠키 세팅)")
    @PostMapping("/connection-login")
    public ResponseEntity<ApiResponse<Map<String, Object>>> connectionLogin(
            @Valid @RequestBody ConnectionLoginRequest req,
            jakarta.servlet.http.HttpServletResponse res) {

        String jwt = connectionLoginService.loginWithConnectionCode(req.getConnectionCode());

        cookieHelper.setAuthCookie(res, jwt);

        return ApiResponse.okEntity(Map.of("cookieSet", true));
    }
}
