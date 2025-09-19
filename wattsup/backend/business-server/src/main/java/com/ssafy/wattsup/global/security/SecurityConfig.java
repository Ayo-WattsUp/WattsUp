package com.ssafy.wattsup.global.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.global.security.oauth.JwtAuthenticationFilter;
import com.ssafy.wattsup.user.service.UserService;

import jakarta.servlet.Filter;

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
			"/actuator/**",
			"/login/**",
			"/dev/**"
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
				.csrf(csrf -> csrf
						// 외부 POST 수신 필요 시 여기서 제외 처리
						// .ignoringRequestMatchers("/smartthings/webhook/**")
						.disable())
				.authorizeHttpRequests(auth -> auth
						.requestMatchers(SWAGGER_WHITELIST).permitAll()
						.requestMatchers(PUBLIC_ENDPOINTS).permitAll()
						.anyRequest().authenticated())
				.logout(logout -> logout
						.logoutUrl("/logout")
						.logoutSuccessUrl("/"));

		// ✅ JWT 쿠키 인증 필터 추가 (UsernamePasswordAuthenticationFilter 앞에)
		http.addFilterBefore(jwtAuthFilter(), UsernamePasswordAuthenticationFilter.class);

		return http.build();
	}

	@Bean
	public Filter jwtAuthFilter() {
		return new JwtAuthenticationFilter(tokenIssuer, userService);
	}
}
