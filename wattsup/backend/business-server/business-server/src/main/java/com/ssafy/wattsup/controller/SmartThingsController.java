package com.ssafy.wattsup.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClientService;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.reactive.function.client.WebClient;

@Controller
public class SmartThingsController {

    @Autowired
    private OAuth2AuthorizedClientService authorizedClientService;

    /**
     * 로그인 성공 후 보여줄 메인 페이지
     * @AuthenticationPrincipal을 통해 로그인된 사용자 정보를 가져올 수 있습니다.
     */
    @GetMapping("/")
    public String index(Model model, @AuthenticationPrincipal OAuth2User principal) {
        // principal 객체에서 사용자 이름 등 정보를 가져와 모델에 추가할 수 있습니다.
        model.addAttribute("userName", principal.getAttribute("email")); // 예시: yml에 설정한 user-name-attribute
        return "index"; // index.html 템플릿을 보여줌
    }

    /**
     * SmartThings 기기 목록을 조회하는 예제 API
     */
    @GetMapping("/devices")
    public String getDevices(Model model, @AuthenticationPrincipal OAuth2User principal) {
        // 현재 인증된 클라이언트 정보를 가져옵니다.
        OAuth2AuthorizedClient client = authorizedClientService
                .loadAuthorizedClient("smartthings", principal.getName());

        // 액세스 토큰을 가져옵니다.
        String accessToken = client.getAccessToken().getTokenValue();

        // WebClient를 사용하여 SmartThings API 호출
        WebClient webClient = WebClient.builder()
                .baseUrl("https://api.smartthings.com/v1")
                .defaultHeader("Authorization", "Bearer " + accessToken)
                .build();

        // API 호출 실행 (실제로는 비동기 처리가 더 좋습니다)
        String devices = webClient.get()
                .uri("/devices")
                .retrieve()
                .bodyToMono(String.class)
                .block(); // 예제를 위해 동기 방식으로 호출

        model.addAttribute("devices", devices);
        return "devices"; // devices.html 템플릿에 결과를 담아 보여줌
    }
}