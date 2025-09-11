package com.ssafy.wattsup.controller;

import com.ssafy.wattsup.service.SmartThingsService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

import java.util.Map;

@RestController
@RequiredArgsConstructor
public class DeviceController {

    private final SmartThingsService smartThingsService;

    // 루트(/api) 경로 접속 시 로그인한 사용자 정보와 환영 메시지를 보여줍니다.
    @GetMapping("/")
    public Map<String, Object> index(@AuthenticationPrincipal OAuth2User principal) {
        return principal.getAttributes();
    }

    // '/api/devices' 경로로 접속 시 사용자의 기기 목록을 JSON 형태로 반환합니다.
    @GetMapping("/devices")
    public Mono<String> getDevices(
            // Spring Security가 현재 로그인된 사용자의 인증 정보(Access Token 포함)를 자동으로 주입해줍니다.
            // "smartthings"는 application.yml에 설정한 registration 이름입니다.
            @RegisteredOAuth2AuthorizedClient("smartthings") OAuth2AuthorizedClient authorizedClient
    ) {
        String accessToken = authorizedClient.getAccessToken().getTokenValue();
        return smartThingsService.getDevices(accessToken);
    }
}

