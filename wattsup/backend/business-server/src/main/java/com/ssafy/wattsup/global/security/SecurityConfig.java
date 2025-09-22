package com.ssafy.wattsup.global.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.global.security.oauth.JwtAuthenticationFilter;
import com.ssafy.wattsup.user.service.UserService;

import jakarta.servlet.Filter;

@Configuration
public class SecurityConfig {

	private static final String[] SWAGGER_WHITELIST = {
			"/api/swagger-ui.html",
			"/api/swagger-ui/**",
			"/swagger-ui.html",
			"/swagger-ui/**",
			"/v3/api-docs/**",
			"/v3/api-docs.yaml"
	};

	private static final String[] PUBLIC_ENDPOINTS = {
			"/",
			"/error",
			"/favicon.ico",
			"/actuator/**",
			"/login/**",
			"/api/v1/dev/**",
			"/v1/dev/**",
			"/api/v1/auth/connection-login"
	};

	private final TokenIssuer tokenIssuer;
	private final UserService userService;

	public SecurityConfig(
			TokenIssuer tokenIssuer,
			UserService userService) {
		this.tokenIssuer = tokenIssuer;
		this.userService = userService;
	}

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				.cors(cors -> cors.configurationSource(corsConfigurationSource())) // ✅ CORS 켜기
				.csrf(csrf -> csrf.disable())
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll() // ✅ 프리플라이트 허용
						.requestMatchers(SWAGGER_WHITELIST).permitAll()
						.requestMatchers(PUBLIC_ENDPOINTS).permitAll()
						.anyRequest().authenticated())
				.logout(logout -> logout.logoutUrl("/logout").logoutSuccessUrl("/"));

		http.addFilterBefore(jwtAuthFilter(), UsernamePasswordAuthenticationFilter.class);
		return http.build();
	}

	@Bean
	public Filter jwtAuthFilter() {
		return new JwtAuthenticationFilter(tokenIssuer, userService);
	}

	// ✅ 배포/로컬 모두 허용할 출처(origin) 명시
	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration cfg = new CorsConfiguration();
		cfg.setAllowedOrigins(List.of(
				"https://j13a201.p.ssafy.io", // BN 도메인
				"https://j13a201a.p.ssafy.io", // ST 도메인
				"http://localhost:5173", // FE 로컬
				"http://localhost:8081" // Swagger 로컬

		));
		cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		cfg.setAllowedHeaders(List.of(
				"Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With"));
		cfg.setExposedHeaders(List.of(
				"Authorization", "Location", "Content-Disposition", "Set-Cookie"));
		cfg.setAllowCredentials(true); // 쿠키 사용 시 필수
		cfg.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource src = new UrlBasedCorsConfigurationSource();
		src.registerCorsConfiguration("/**", cfg);
		return src;
	}
}
