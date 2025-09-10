// src/main/java/com/ssafy/wattsup/config/SmartAppConfig.java
package com.ssafy.wattsup.config;

import com.smartthings.sdk.smartapp.core.SmartApp;
import com.smartthings.sdk.smartapp.core.SmartAppDefinition;
import com.smartthings.sdk.smartapp.spring.SpringSmartAppDefinition;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SmartAppConfig {

    @Bean
    public SmartApp smartApp(ApplicationContext applicationContext) {
        // ApplicationContext에서 @Component로 등록된 핸들러들을 자동으로 찾아 SmartApp을 구성합니다.
        SmartAppDefinition definition = SpringSmartAppDefinition.of(applicationContext);
        return SmartApp.of(definition);
    }
}