package com.ssafy.wattsup.user.service;

import java.util.Optional;

import com.ssafy.wattsup.user.dto.response.UserMeResponse;
import com.ssafy.wattsup.user.entity.UserEntity;

public interface UserService {
    UserEntity provisionFromToken(String accessToken, String refreshToken);

    void completeOnboarding(Long userId, String locationId, String nickname,
            String profileImgUrl, Integer householdMembers);

    Optional<UserEntity> findById(Long userId);

    Optional<UserEntity> findByLocationId(String locationId);

    UserMeResponse getMe(Long userId, String locationIdFromPrincipal);

    void deleteMe(Long userId);
}
