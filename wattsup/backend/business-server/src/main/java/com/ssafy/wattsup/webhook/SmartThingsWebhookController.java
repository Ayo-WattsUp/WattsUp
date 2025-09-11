package com.ssafy.wattsup.webhook;

import com.ssafy.wattsup.config.SmartThingsProperties;
import com.ssafy.wattsup.subscription.SubscriptionService;
import com.ssafy.wattsup.webhook.dto.DeviceEvent;
import com.ssafy.wattsup.webhook.dto.StEvent;
import com.ssafy.wattsup.webhook.dto.WebhookRequest;
import com.ssafy.wattsup.webhook.security.SmartThingsSignatureValidator;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/smartthings")
@Slf4j
@RequiredArgsConstructor
public class SmartThingsWebhookController {

    private final SmartThingsProperties props;
    private final SubscriptionService subscriptionService;
    private final SmartThingsSignatureValidator signatureValidator;

    @PostMapping("/webhook")
    public ResponseEntity<?> handleWebhook(@Valid @RequestBody WebhookRequest body,
                                           HttpServletRequest request) {
        if (props.isSignatureRequired() && !signatureValidator.validate(request)) {
            log.warn("SmartThings signature validation failed");
            return ResponseEntity.status(401).build();
        }

        String lifecycle = body.getLifecycle();
        log.debug("Received lifecycle: {}", lifecycle);

        return switch (lifecycle) {
            case "CONFIRMATION" -> ResponseEntity.ok(new ConfirmationResponse(body.getConfirmationData().getChallenge()));
            case "INSTALL" -> {
                var installedApp = body.getInstallData().getInstalledApp();
                var token = body.getInstallData().getAuthToken().getAccessToken();
                subscriptionService.createEnergySubscriptions(installedApp.getInstalledAppId(), installedApp.getConfig(), token);
                yield ResponseEntity.ok(SimpleOk.ok());
            }
            case "UPDATE" -> {
                var installedApp = body.getUpdateData().getInstalledApp();
                var token = body.getUpdateData().getAuthToken().getAccessToken();
                subscriptionService.refreshSubscriptions(installedApp.getInstalledAppId(), installedApp.getConfig(), token);
                yield ResponseEntity.ok(SimpleOk.ok());
            }
            case "EVENT" -> {
                body.getEventData().getEvents()
                        .stream()
                        .filter(e -> "DEVICE_EVENT".equals(e.getEventType()))
                        .map(StEvent::getDeviceEvent)
                        .forEach(this::processDeviceEvent);
                yield ResponseEntity.ok(SimpleOk.ok());
            }
            default -> {
                log.info("Unhandled lifecycle: {}", lifecycle);
                yield ResponseEntity.ok(SimpleOk.ok());
            }
        };
    }

    private void processDeviceEvent(DeviceEvent ev) {
        if (ev == null) return;
        String cap = ev.getCapability();
        String attr = ev.getAttribute();

        if ("powerMeter".equals(cap) && "power".equals(attr)) {
            log.info("[PowerMeter] device={} power={} {}", ev.getDeviceId(), ev.getValue(), ev.getUnit());
            // TODO: DB save
        } else if ("energyMeter".equals(cap) && "energy".equals(attr)) {
            log.info("[EnergyMeter] device={} energy={} {}", ev.getDeviceId(), ev.getValue(), ev.getUnit());
            // TODO: DB save
        } else if ("powerConsumptionReport".equals(cap) && "powerConsumption".equals(attr)) {
            log.info("[PowerConsumptionReport] device={} payload={}", ev.getDeviceId(), ev.getValue());
            // TODO: JSON -> Domain 저장
        } else {
            log.debug("Ignored event: cap={}, attr={}", cap, attr);
        }
    }

    // 간단 응답 DTO
    record ConfirmationResponse(String challenge) {}
    record SimpleOk(int statusCode) { static SimpleOk ok(){ return new SimpleOk(200); } }
}
