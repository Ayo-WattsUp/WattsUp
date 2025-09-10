package com.ssafy.wattsup.global.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    private static final String[] SWAGGER_WHITELIST = {
            "/swagger-ui.html",
            "/swagger-ui/**",
            "/v3/api-docs/**",
            "/v3/api-docs.yaml"
    };

    private static final String[] PUBLIC_ENDPOINTS = {
            "/",
            "/error",
            "/favicon.ico",
            "/actuator/health",
            "/actuator/info",
            "/login/**",
            "/oauth2/**", // OAuth2 시작/콜백
            // "/smartthings/webhook/**" // 웹훅 사용 시 CSRF 제외 및 공개 필요하면 추가
    };

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf
                        // 웹훅처럼 외부 POST 수신이 필요하면 여기에 추가
                        // .ignoringRequestMatchers("/smartthings/webhook/**")
                        .disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(SWAGGER_WHITELIST).permitAll()
                        .requestMatchers(PUBLIC_ENDPOINTS).permitAll()
                        .anyRequest().authenticated())
                .oauth2Login(oauth -> oauth
                        // 단일 공급자라면 커스텀 로그인 페이지 대신 바로 OAuth2로 유도하려면 다음 설정 유지
                        // .loginPage("/oauth2/authorization/smartthings")
                        .authorizationEndpoint(Customizer.withDefaults()))
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .logoutSuccessUrl("/"));

        return http.build();
    }
}
