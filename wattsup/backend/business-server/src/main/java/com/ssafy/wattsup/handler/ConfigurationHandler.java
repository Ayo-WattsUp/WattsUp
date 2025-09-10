// src/main/java/com/ssafy/wattsup/handler/ConfigurationHandler.java
package com.ssafy.wattsup.handler;

import com.smartthings.sdk.smartapp.core.Response;
import com.smartthings.sdk.smartapp.core.models.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.Collections;

@Component // 이 클래스를 Spring Bean으로 등록
public class ConfigurationHandler implements com.smartthings.sdk.smartapp.core.extensions.ConfigurationHandler {

    private final Logger logger = LoggerFactory.getLogger(ConfigurationHandler.class);

    @Override
    public ExecutionResponse handle(ExecutionRequest request) {
        logger.info("CONFIGURATION received: phase={}, pageId={}", request.getPhase(), request.getPageId());

        if (request.getPhase() == ConfigurationPhase.INITIALIZE) {
            ConfigurationResponseData responseData = new ConfigurationResponseData();
            InitializedConfiguration initialized = new InitializedConfiguration();
            initialized.setFirstPageId("mainPage");
            responseData.setInitialize(initialized);
            return Response.ok(responseData);
        } else { // PAGE phase
            Page page = new Page();
            page.setPageId("mainPage");
            page.setName("Watt's Up 설정 페이지");
            page.setNextPageId(null);
            page.setComplete(true);

            Section section = new Section();
            section.setName("알림");
            ParagraphSetting paragraph = new ParagraphSetting();
            paragraph.setName("info");
            paragraph.setDescription("Watt's Up SmartApp이 성공적으로 설치됩니다.");
            section.setSettings(Collections.singletonList(paragraph));
            page.setSections(Collections.singletonList(section));

            PageResponseData pageResponseData = new PageResponseData();
            pageResponseData.setPage(page);
            ConfigurationResponseData responseData = new ConfigurationResponseData();
            responseData.setPage(pageResponseData);
            return Response.ok(responseData);
        }
    }
}