package com.ssafy.wattsup.user.service.impl;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.device.repository.DeviceRepository;
import com.ssafy.wattsup.favorite.repository.FavoriteRepository;
import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.recommendation.repository.RecommendationRepository;
import com.ssafy.wattsup.user.dto.response.UserMeResponse;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.repository.UserRepository;
import com.ssafy.wattsup.user.service.UserService;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final RecommendationRepository recommendationRepository;
    private final UserRepository userRepository;
    private final FavoriteRepository favoriteRepository;
    private final DeviceRepository deviceRepository;

    @Transactional
    @Override
    public UserEntity provisionFromToken(String accessToken, String refreshToken) {
        // SmartThings는 이메일을 제공하지 않으므로 임시 사용자 생성
        UserEntity user = UserEntity.builder()
                .email(null)
                .nickname(null) // 온보딩에서 입력
                .stAccessToken(accessToken)
                .stRefreshToken(refreshToken)
                .build();
        return userRepository.save(user);
    }

    @Transactional
    @Override
    public void completeOnboarding(Long userId, String email, String nickname) {
        if (email == null || email.isBlank())
            throw new IllegalArgumentException("email is required");
        if (nickname == null || nickname.isBlank()) {
            nickname = "User_" + UUID.randomUUID().toString().substring(0, 8);
        }
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("user not found"));
        user.setEmail(email);
        user.setNickname(nickname);
        // JPA 변경감지로 업데이트
    }

    @Override
    public Optional<UserEntity> findById(Long userId) {
        return userRepository.findById(userId);
    }

    @Override
    public Optional<UserEntity> findByEmail(String email) {
        return userRepository.findByEmail(email);
    }

    @Override
    public UserMeResponse getMe(Long userId, String emailFromPrincipal) {
        UserEntity user = null;
        if (userId != null)
            user = userRepository.findById(userId).orElse(null);
        if (user == null && emailFromPrincipal != null)
            user = userRepository.findByEmail(emailFromPrincipal).orElse(null);
        if (user == null)
            throw new IllegalArgumentException("user not found");
        return new UserMeResponse(
                user.getUserId(),
                user.getEmail(),
                user.getNickname(),
                user.getCreatedAt(),
                user.getUpdatedAt());
    }

    @Transactional
    @Override
    public void deleteMe(Long userId) {
        if (userId == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }

        // 존재 확인 + 엔티티 로드 (마지막에 delete(entity) 쓰려면 필요)
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        // 1) favorites (리포지토리 메서드명: deleteByUserId 로 맞추세요)
        favoriteRepository.deleteAllByUserId(userId);

        // 2) recommendations (device 종속)
        recommendationRepository.deleteByUserIdViaDevice(userId);

        // 3) devices
        deviceRepository.deleteByUserId(userId);

        // 4) user
        userRepository.delete(user);
    }

}
