package com.ssafy.wattsup.auth.service.impl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ssafy.wattsup.auth.service.ConnectionLoginService;
import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ConnectionLoginServiceImpl implements ConnectionLoginService {

    private final UserRepository userRepository;
    private final TokenIssuer tokenIssuer;

    @Override
    public String loginWithConnectionCode(String connectionCode) {
        if (connectionCode == null || connectionCode.isBlank()) {
            throw new IllegalArgumentException("connectionCode is required");
        }
        UserEntity user = userRepository.findByConnectionCode(connectionCode)
                .orElseThrow(() -> new IllegalArgumentException("invalid connectionCode"));

        // 30일 만료 AccessToken 발급 (TokenIssuer 설정에 따름)
        return tokenIssuer.issue(user.getUserId());
    }
}
