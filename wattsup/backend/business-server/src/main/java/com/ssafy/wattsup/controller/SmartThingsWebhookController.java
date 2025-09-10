package com.ssafy.wattsup.controller;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Map;

@RestController
public class SmartThingsWebhookController {

    private final WebClient webClient = WebClient.create();

    @PostMapping(value = "/smartapp", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> handle(@RequestBody Map<String, Object> body) {
        Object lifecycle = body.get("lifecycle");
        if ("CONFIRMATION".equals(lifecycle)) {
            Map<String, Object> confirm = (Map<String, Object>) body.get("confirmationData");
            String url = (String) confirm.get("confirmationUrl");
            // SmartThings가 준 확인 URL로 GET (유효시간 짧음)
            try {
                webClient.get().uri(url).retrieve().toBodilessEntity().block();
                System.out.println("Domain confirmation completed: " + url);
            } catch (Exception e) {
                System.err.println("Domain confirmation failed: " + e.getMessage());
            }
        }
        // SDK 없이도 우선 200만 돌려주면 확인 단계는 통과 가능
        return ResponseEntity.ok(Map.of("status", "ok"));
    }
}
