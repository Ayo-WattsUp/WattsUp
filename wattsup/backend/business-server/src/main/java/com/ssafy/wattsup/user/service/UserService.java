package com.ssafy.wattsup.user.service;

import java.util.Optional;

import com.ssafy.wattsup.user.dto.response.UserMeResponse;
import com.ssafy.wattsup.user.entity.UserEntity;

public interface UserService {
    UserEntity provisionFromToken(String accessToken, String refreshToken);

    void completeOnboarding(Long userId, String email, String nickname, String profileImgUrl);

    Optional<UserEntity> findById(Long userId);

    Optional<UserEntity> findByEmail(String email);

    UserMeResponse getMe(Long userId, String emailFromPrincipal);

    void deleteMe(Long userId);

}
