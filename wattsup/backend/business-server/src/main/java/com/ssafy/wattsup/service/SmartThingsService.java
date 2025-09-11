package com.ssafy.wattsup.service;

import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

@Service
public class SmartThingsService {

    private final WebClient webClient;

    // WebClient 기본 설정
    public SmartThingsService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.baseUrl("https://api.smartthings.com/v1").build();
    }

    // Access Token을 이용해 기기 목록을 가져오는 메소드
    public Mono<String> getDevices(String accessToken) {
        return webClient.get()
                .uri("/devices")
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .bodyToMono(String.class); // 실제로는 Device[] DTO 클래스로 받는 것이 좋습니다.
    }

    // 특정 기기의 상태를 가져오는 메소드 (예시)
    public Mono<String> getDeviceStatus(String accessToken, String deviceId) {
        return webClient.get()
                .uri(uriBuilder -> uriBuilder.path("/devices/{deviceId}/status").build(deviceId))
                .header("Authorization", "Bearer " + accessToken)
                .retrieve()
                .bodyToMono(String.class);
    }
}