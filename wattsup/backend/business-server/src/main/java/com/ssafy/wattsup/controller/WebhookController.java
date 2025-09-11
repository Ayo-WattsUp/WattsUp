package com.ssafy.wattsup.controller;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.ssafy.wattsup.service.HttpSignatureService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;

@RestController
@RequestMapping("/webhook")
@RequiredArgsConstructor // Lombok: final 필드에 대한 생성자를 자동 생성
public class WebhookController {

    private static final Logger logger = LoggerFactory.getLogger(WebhookController.class);
    private final HttpSignatureService httpSignatureService;
    private final WebClient.Builder webClientBuilder;
    private final Gson gson = new Gson();

    @PostMapping("/smartthings")
    public ResponseEntity<String> receiveSmartThingsWebhook(@RequestBody String payload, HttpServletRequest request) {

        String rawAuthHeader = request.getHeader("Authorization");
        logger.info("수신된 원본 Authorization 헤더: {}", rawAuthHeader);

        // 1. 서명 검증 (가장 먼저 수행)
        if (!httpSignatureService.verify(request)) {
            logger.warn("HTTP 서명 검증에 실패하여 요청을 거부합니다.");
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Signature verification failed.");
        }

        logger.info("서명 검증 성공! 페이로드: {}", payload);

        // 2. 페이로드를 JSON으로 파싱하고 lifecycle 확인
        JsonObject root = gson.fromJson(payload, JsonObject.class);
        String lifecycle = root.get("lifecycle").getAsString();

        switch (lifecycle) {
            case "CONFIRMATION":
                handleConfirmation(root);
                break;
            case "EVENT":
                handleEvent(root);
                break;
            // 다른 lifecycle(INSTALL, UPDATE, UNINSTALL 등)도 필요에 따라 추가
            default:
                logger.info("처리되지 않은 lifecycle: {}", lifecycle);
                break;
        }

        return ResponseEntity.ok("Event processed successfully.");
    }

    /**
     * CONFIRMATION 생명주기를 처리합니다.
     * @param root 수신된 JSON 데이터
     */
    private void handleConfirmation(JsonObject root) {
        String confirmationUrl = root.getAsJsonObject("confirmationData")
                .get("confirmationUrl")
                .getAsString();

        logger.info("CONFIRMATION 요청 수신. 확인 URL로 GET 요청을 보냅니다: {}", confirmationUrl);

        // 비동기적으로 confirmationUrl에 GET 요청을 보냅니다.
        webClientBuilder.build().get()
                .uri(confirmationUrl)
                .retrieve()
                .toBodilessEntity()
                .doOnSuccess(response -> logger.info("CONFIRMATION GET 요청 성공. 상태 코드: {}", response.getStatusCode()))
                .doOnError(error -> logger.error("CONFIRMATION GET 요청 실패", error))
                .subscribe(); // 요청 실행
    }

    /**
     * EVENT 생명주기를 처리합니다. (예: 기기 상태 변경)
     * @param root 수신된 JSON 데이터
     */
    private void handleEvent(JsonObject root) {
        logger.info("EVENT 수신됨. 이벤트 처리 로직을 실행합니다.");
        // 이벤트 데이터 파싱
        JsonObject eventData = root.getAsJsonObject("eventData");
        if (eventData != null && eventData.has("events")) {
            eventData.getAsJsonArray("events").forEach(eventElement -> {
                JsonObject deviceEvent = eventElement.getAsJsonObject().getAsJsonObject("deviceEvent");
                if (deviceEvent != null) {
                    String deviceId = deviceEvent.get("deviceId").getAsString();
                    String capability = deviceEvent.get("capability").getAsString();
                    String attribute = deviceEvent.get("attribute").getAsString();
                    String value = deviceEvent.get("value").isJsonNull() ? "null" : deviceEvent.get("value").getAsString();

                    logger.info("디바이스 이벤트: [DeviceID: {}, Capability: {}, Attribute: {}, Value: {}]",
                            deviceId, capability, attribute, value);

                    // 💡 여기서부터 실제 비즈니스 로직을 구현합니다.
                    // 예: 'powerConsumption' capability의 'power' attribute 값이 변경되면 DB에 저장
                    if ("powerConsumption".equals(capability) && "power".equals(attribute)) {
                        double powerValue = Double.parseDouble(value);
                        System.out.printf("⚡️ 실시간 전력 사용량 감지! 기기(%s): %.2f W%n", deviceId, powerValue);
                        // TODO: 이 데이터를 데이터베이스에 저장하거나 웹소켓으로 클라이언트에게 전송
                    }
                }
            });
        }
    }
}
