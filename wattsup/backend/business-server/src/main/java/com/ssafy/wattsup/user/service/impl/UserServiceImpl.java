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
        // SmartThings는 이메일을 주지 않음 → locationId는 온보딩에서 받음
        UserEntity user = UserEntity.builder()
                .locationId(null)
                .nickname(null)
                .householdMembers(1)
                .stAccessToken(accessToken)
                .stRefreshToken(refreshToken)
                .build();
        return userRepository.save(user);
    }

    @Transactional
    @Override
    public void completeOnboarding(Long userId, String locationId, String nickname,
            String profileImgUrl, Integer householdMembers) {
        if (locationId == null || locationId.isBlank()) {
            throw new IllegalArgumentException("locationId is required");
        }
        if (nickname == null || nickname.isBlank()) {
            nickname = "User_" + UUID.randomUUID().toString().substring(0, 8);
        }
        if (householdMembers != null && householdMembers < 1) {
            throw new IllegalArgumentException("householdMembers must be >= 1");
        }

        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("user not found"));

        user.setLocationId(locationId); // ✅
        user.setNickname(nickname);
        if (profileImgUrl != null && !profileImgUrl.isBlank()) {
            user.setProfileImgUrl(profileImgUrl);
        }
        if (householdMembers != null) {
            user.setHouseholdMembers(householdMembers);
        } else if (user.getHouseholdMembers() == null) {
            user.setHouseholdMembers(1);
        }
    }

    @Transactional
    public void completeOnboarding(Long userId, String locationId, String nickname) {
        completeOnboarding(userId, locationId, nickname, null, null);
    }

    @Override
    public Optional<UserEntity> findById(Long userId) {
        return userRepository.findById(userId);
    }

    @Override
    public Optional<UserEntity> findByLocationId(String locationId) {
        return userRepository.findByLocationId(locationId);
    }

    @Override
    public UserMeResponse getMe(Long userId, String locationIdFromPrincipal) {
        UserEntity user = null;

        if (userId != null) {
            user = userRepository.findById(userId).orElse(null);
        }
        if (user == null) {
            throw new IllegalArgumentException("user not found");
        }

        return new UserMeResponse(
                user.getUserId(),
                user.getLocationId(),
                user.getNickname(),
                user.getProfileImgUrl(),
                user.getHouseholdMembers(),
                user.getConnectionCode(),
                user.getCreatedAt(),
                user.getUpdatedAt());
    }

    @Transactional
    @Override
    public void deleteMe(Long userId) {
        if (userId == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "로그인이 필요합니다.");
        }

        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        favoriteRepository.deleteAllByUserId(userId);
        recommendationRepository.deleteByUserIdViaDevice(userId);
        deviceRepository.deleteByUserId(userId);
        userRepository.delete(user);
    }
}
