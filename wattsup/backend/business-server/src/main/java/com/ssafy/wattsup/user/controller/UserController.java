package com.ssafy.wattsup.user.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.common.response.ApiResponse;
import com.ssafy.wattsup.global.security.oauth.SecurityUtils;
import com.ssafy.wattsup.user.dto.request.UserUpdateRequest;
import com.ssafy.wattsup.user.dto.response.UserMeResponse;
import com.ssafy.wattsup.user.service.UserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@Tag(name = "Users", description = "사용자 API")
public class UserController {

    private final UserService userService;

    @Operation(summary = "내 정보 조회", description = "현재 로그인한 사용자의 정보를 조회합니다.")
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserMeResponse>> getMe() {
        Long userId = SecurityUtils.getCurrentUserId();
        return ApiResponse.okEntity(userService.getMe(userId, null));
    }

    @Operation(summary = "내 정보 수정", description = "locationId/닉네임/프로필 이미지/세대원 수를 갱신합니다.")
    @PostMapping("/me")
    public ResponseEntity<ApiResponse<Void>> createOrUpdateMe(
            @Valid @RequestBody UserUpdateRequest req) {
        Long userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ApiResponse.fail(
                    HttpStatus.UNAUTHORIZED,
                    "AUTH_401", "Unauthorized", "로그인이 필요합니다.");
        }
        userService.completeOnboarding(
                userId,
                req.getLocationId(),
                req.getNickname(),
                req.getProfileImgUrl(),
                req.getHouseholdMembers());
        return ApiResponse.noContent();
    }

    @Operation(summary = "내 계정 삭제", description = "현재 로그인한 사용자의 계정을 삭제합니다.")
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
