package com.ssafy.wattsup.global.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.global.security.oauth.JwtAuthenticationFilter;
import com.ssafy.wattsup.global.security.oauth.OAuth2LoginSuccessHandler;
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
			"/actuator/health",
			"/actuator/info",
			"/login/**",
			"/oauth2/**", // OAuth2 시작/콜백
			"/smart/login", // 새 로그인 시작 URL
			"/smart/oauth/**", // 콜백 포함
			"/dev/**"
			// "/smartthings/webhook/**" // 웹훅 수신 시 공개 필요하면 추가
	};

	private final OAuth2LoginSuccessHandler successHandler;
	private final TokenIssuer tokenIssuer;
	private final UserService userService;

	public SecurityConfig(OAuth2LoginSuccessHandler successHandler,
			TokenIssuer tokenIssuer,
			UserService userService) {
		this.successHandler = successHandler;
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
				.oauth2Login(oauth -> oauth
						.authorizationEndpoint(Customizer.withDefaults())
						.successHandler(successHandler)) // ✅ 성공 핸들러 연결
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
