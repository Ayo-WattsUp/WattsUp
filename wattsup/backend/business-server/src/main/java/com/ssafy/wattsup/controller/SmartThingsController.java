// package com.ssafy.wattsup.controller;

// import org.springframework.http.HttpHeaders;
// import org.springframework.security.core.annotation.AuthenticationPrincipal;
// import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
// import
// org.springframework.security.oauth2.client.annotation.RegisteredOAuth2AuthorizedClient;
// import org.springframework.security.oauth2.core.user.OAuth2User;
// import org.springframework.stereotype.Controller;
// import org.springframework.ui.Model;
// import org.springframework.web.bind.annotation.GetMapping;
// import org.springframework.web.client.RestClient;

// /**
// * SmartThings 연동 예시 컨트롤러 (MVC + RestClient)
// * - WebFlux 제거 환경에 맞춤
// * - 액세스 토큰은 @RegisteredOAuth2AuthorizedClient 로 주입
// */
// @Controller
// public class SmartThingsController {

// private final RestClient restClient;

// public SmartThingsController() {
// // baseUrl만 고정해둔 RestClient (토큰은 요청마다 헤더로 설정)
// this.restClient = RestClient.builder()
// .baseUrl("https://api.smartthings.com/v1")
// .build();
// }

// /**
// * 로그인 성공 후 보여줄 메인 페이지
// */
// @GetMapping("/")
// public String index(Model model, @AuthenticationPrincipal OAuth2User
// principal) {
// // email 속성은 provider 설정(user-name-attribute)에 따라 없을 수 있음
// String userName = principal != null
// ? (String) principal.getAttributes().getOrDefault("email",
// principal.getAttributes().getOrDefault("name", "사용자"))
// : "사용자";

// model.addAttribute("userName", userName);
// return "index"; // templates/index.html
// }

// /**
// * SmartThings 기기 목록 조회 (동기 방식)
// */
// @GetMapping("/devices")
// public String getDevices(
// Model model,
// // smartthings는 registrationId와 동일해야 함
// @RegisteredOAuth2AuthorizedClient("smartthings") OAuth2AuthorizedClient
// client) {

// if (client == null || client.getAccessToken() == null) {
// model.addAttribute("devices", "인증 정보가 없습니다. 다시 로그인해 주세요.");
// return "devices";
// }

// String accessToken = client.getAccessToken().getTokenValue();

// // 동기 호출 (RestClient)
// String devicesJson = restClient.get()
// .uri("/devices")
// .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
// .retrieve()
// .body(String.class);

// model.addAttribute("devices", devicesJson); // 문자열(JSON) 그대로 넘김
// return "devices"; // templates/devices.html
// }
// }
