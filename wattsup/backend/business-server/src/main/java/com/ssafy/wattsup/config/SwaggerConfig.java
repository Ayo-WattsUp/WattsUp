package com.ssafy.wattsup.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("WATTSUP API")
                        .description("SmartThings 기반 전력 소비 분석 & 추천 API")
                        .version("v1.0.0"));
    }
}
