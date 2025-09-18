package com.ssafy.wattsup.user.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.user.dto.request.UserUpdateRequest;
import com.ssafy.wattsup.user.dto.response.UserMeResponse;
import com.ssafy.wattsup.user.service.UserService;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "사용자 API")
public class UserController {

    private final UserService userService;

    // 내 정보
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserMeResponse>> getMe() {
        Long userId = SecurityUtils.getCurrentUserId();
        String email = SecurityUtils.getCurrentUserEmail();
        return ApiResponse.okEntity(userService.getMe(userId, email));
    }

    // 온보딩(최초 1회) - email/nickname 확정
    @PutMapping("/me")
    public ResponseEntity<ApiResponse<Void>> updateMe(@Valid @RequestBody UserUpdateRequest req) {
        Long userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ApiResponse.fail(
                    org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "AUTH_401", "Unauthorized", "로그인이 필요합니다.");
        }
        userService.completeOnboarding(userId, req.getEmail(), req.getNickname());
        return ApiResponse.noContent();
    }

    // 내 계정 삭제
    @DeleteMapping("/me")
    public ResponseEntity<ApiResponse<Void>> deleteMe() {
        Long userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ApiResponse.fail(
                    HttpStatus.UNAUTHORIZED,
                    "AUTH_401", "Unauthorized", "로그인이 필요합니다.");
        }
        userService.deleteMe(userId);
        return ApiResponse.noContent(); // 204
    }
}
