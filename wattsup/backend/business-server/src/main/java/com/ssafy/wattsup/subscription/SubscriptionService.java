package com.ssafy.wattsup.subscription;

import com.ssafy.wattsup.config.SmartThingsProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class SubscriptionService {

    private final RestTemplate restTemplate;
    private final SmartThingsProperties props;

    public void createEnergySubscriptions(String installedAppId, Map<String, Object> config, String accessToken) {
        List<String> deviceIds = extractDeviceIds(config);
        if (CollectionUtils.isEmpty(deviceIds)) {
            log.warn("No devices selected. Skipping subscription creation.");
            return;
        }
        for (String deviceId : deviceIds) {
            for (String cap : List.of("powerMeter", "energyMeter", "powerConsumptionReport")) {
                createDeviceSubscription(installedAppId, deviceId, cap, accessToken);
            }
        }
    }

    public void refreshSubscriptions(String installedAppId, Map<String, Object> config, String accessToken) {
        deleteAllSubscriptions(installedAppId, accessToken);
        createEnergySubscriptions(installedAppId, config, accessToken);
    }

    private void createDeviceSubscription(String installedAppId, String deviceId, String capability, String token) {
        Map<String, Object> body = Map.of(
                "sourceType", "DEVICE",
                "device", Map.of(
                        "deviceId", deviceId,
                        "componentId", "main",
                        "capability", capability,
                        "attribute", "*",
                        "stateChangeOnly", true,
                        "subscriptionName", capability + "_subscription_" + deviceId
                )
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);

        String url = props.getApiBaseUrl() + "/installedapps/" + installedAppId + "/subscriptions";
        ResponseEntity<String> resp = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), String.class);
        log.info("Create subscription({}:{}) -> status={}, body={}", deviceId, capability, resp.getStatusCode(), resp.getBody());
    }

    private void deleteAllSubscriptions(String installedAppId, String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        String url = props.getApiBaseUrl() + "/installedapps/" + installedAppId + "/subscriptions";
        restTemplate.exchange(url, HttpMethod.DELETE, new HttpEntity<>(headers), Void.class);
        log.info("Deleted all subscriptions for installedAppId={}", installedAppId);
    }

    @SuppressWarnings("unchecked")
    private List<String> extractDeviceIds(Map<String, Object> config) {
        if (config == null) return List.of();
        Object meters = config.get("meters"); // 구성 키 이름은 SmartApp UI 설계에 맞게 조정
        if (meters instanceof Map<?,?> m) {
            Object devices = m.get("devices");
            if (devices instanceof List<?> list) {
                return list.stream().map(Object::toString).toList();
            }
        }
        return List.of();
    }
}
