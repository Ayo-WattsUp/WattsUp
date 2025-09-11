package com.ssafy.wattsup.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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
                // 웹훅/콜백/헬스 경로는 CSRF 제외
                .csrf(csrf -> csrf.ignoringRequestMatchers(
                        "/api/smartthings/**", "/smartthings/**",
                        "/oauth/callback", "/actuator/**", "/health", "/api/health"
                ))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/smartthings/**", "/smartthings/**").permitAll()
                        .requestMatchers("/oauth/callback", "/actuator/**", "/health", "/api/health").permitAll()
                        .anyRequest().permitAll()
                )
                // 로그인 기능은 비활성(웹훅 서버이므로)
                .formLogin(form -> form.disable())
                .logout(logout -> logout.disable())
                .httpBasic(Customizer.withDefaults());

        // 절대 .oauth2Login() 추가하지 마세요 (추가하면 ClientRegistrationRepository가 필요해져서 또 죽음)
        return http.build();
    }
}
