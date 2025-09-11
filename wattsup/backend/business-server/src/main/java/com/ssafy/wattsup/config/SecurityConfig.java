package com.ssafy.wattsup.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import static org.springframework.security.config.Customizer.withDefaults;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // SmartThings 웹훅은 세션/폼 없이 POST로 들어옴 → CSRF 예외
                .csrf(csrf -> csrf.ignoringRequestMatchers("/smartthings/**"))

                .authorizeHttpRequests(authorize -> authorize
                        // 웹훅은 무조건 열어둠
                        .requestMatchers("/smartthings/**").permitAll()
                        // (필요시) 헬스체크/정적 리소스 등 열어둘 경로 추가
                        .requestMatchers("/health").permitAll()
                        .anyRequest().authenticated() // 모든 요청에 대해 인증을 요구
                )
                .oauth2Login(Customizer.withDefaults()); // OAuth2 로그인 기능 활성화, 기본 설정 사용

        return http.build();
    }
}
