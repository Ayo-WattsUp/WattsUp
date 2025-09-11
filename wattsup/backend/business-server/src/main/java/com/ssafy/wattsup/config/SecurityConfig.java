package com.ssafy.wattsup.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.config.Customizer;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // CSRF(Cross-Site Request Forgery) 보호 기능을 비활성화합니다..
                // 웹훅은 외부 서비스(SmartThings)로부터의 POST 요청이므로 CSRF 토큰 검증이 필요 없습니다.
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(authorize -> authorize
                        // '/webhook/**' 경로로 오는 모든 요청은 인증 없이 허용합니다.
                        .requestMatchers("/webhook/**").permitAll()
                        // 그 외의 모든 요청은 인증된 사용자만 접근 가능하도록 설정합니다.
                        .anyRequest().authenticated()
                )
                // OAuth2 로그인을 활성화합니다. .yml 파일의 설정을 자동으로 사용합니다.
                .oauth2Login(Customizer.withDefaults());

        return http.build();
    }
}