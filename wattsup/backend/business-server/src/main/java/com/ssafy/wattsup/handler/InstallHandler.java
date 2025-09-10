// src/main/java/com/ssafy/wattsup/handler/InstallHandler.java
package com.ssafy.wattsup.handler;

import com.smartthings.sdk.smartapp.core.Response;
import com.smartthings.sdk.smartapp.core.models.ExecutionRequest;
import com.smartthings.sdk.smartapp.core.models.ExecutionResponse;
import com.smartthings.sdk.smartapp.core.models.InstallResponseData;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Component // 이 클래스를 Spring Bean으로 등록
public class InstallHandler implements com.smartthings.sdk.smartapp.core.extensions.InstallHandler {
    private final Logger logger = LoggerFactory.getLogger(InstallHandler.class);

    @Override
    public ExecutionResponse handle(ExecutionRequest request) {
        logger.info("INSTALL received: " + request);
        // 앱 설치 시 필요한 로직 (예: 구독 생성)을 여기에 추가합니다.
        return Response.ok(new InstallResponseData());
    }
}