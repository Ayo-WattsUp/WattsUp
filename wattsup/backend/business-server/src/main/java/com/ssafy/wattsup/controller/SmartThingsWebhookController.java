// src/main/java/com/ssafy/wattsup/controller/SmartThingsWebhookController.java
package com.ssafy.wattsup.controller;

import com.smartthings.sdk.smartapp.core.SmartApp;
import com.smartthings.sdk.smartapp.core.models.ExecutionRequest;
import com.smartthings.sdk.smartapp.core.models.ExecutionResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SmartThingsWebhookController {

    private final SmartApp smartApp;

    public SmartThingsWebhookController(SmartApp smartApp) {
        this.smartApp = smartApp;
    }

    @PostMapping("/smartapp")
    public ExecutionResponse handle(@RequestBody ExecutionRequest request) {
        // 요청 본문을 ExecutionRequest 객체로 받아 SmartApp에 전달하면 끝입니다.
        return smartApp.execute(request);
    }
}