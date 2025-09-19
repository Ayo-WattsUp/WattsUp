package com.ssafy.wattsup.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI openAPI(
            @Value("${swagger.server.url:}") String serverUrl) {
        final String schemeName = "bearerAuth";

//        Server server = new Server().url("/api");

        OpenAPI api = new OpenAPI()
                .info(new Info().title("WattsUp API").version("v1"))
                .components(new Components().addSecuritySchemes(
                        schemeName,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(schemeName));
//                .servers(List.of(server));

        // ✅ Swagger가 http로 가지 않게 서버 URL을 명시적으로 고정
        if (serverUrl != null && !serverUrl.isBlank()) {
            api.setServers(List.of(new Server().url(serverUrl)));
        }
        return api;
    }

}