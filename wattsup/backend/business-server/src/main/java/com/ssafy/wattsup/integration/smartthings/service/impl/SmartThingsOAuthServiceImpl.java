package com.ssafy.wattsup.integration.smartthings.service.impl;

import java.net.URI;
import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import com.ssafy.wattsup.integration.smartthings.dto.response.SmartThingsTokenResponse;
import com.ssafy.wattsup.integration.smartthings.service.SmartThingsOAuthService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SmartThingsOAuthServiceImpl implements SmartThingsOAuthService {

    private final RestTemplate restTemplate;

    @Value("${spring.security.oauth2.client.provider.smartthings.token-uri}")
    private String tokenUri;

    @Value("${spring.security.oauth2.client.registration.smartthings.client-id}")
    private String clientId;

    @Value("${spring.security.oauth2.client.registration.smartthings.client-secret}")
    private String clientSecret;

    @Value("${spring.security.oauth2.client.registration.smartthings.redirect-uri}")
    private String redirectUri;

    @Override
    public SmartThingsTokenResponse exchangeCode(String code) {
        // x-www-form-urlencoded 바디 구성
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("code", code);
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("redirect_uri", redirectUri);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        headers.setAcceptCharset(java.util.List.of(StandardCharsets.UTF_8));
        headers.setAccept(java.util.List.of(MediaType.APPLICATION_JSON));

        HttpEntity<MultiValueMap<String, String>> req = new HttpEntity<>(form, headers);

        ResponseEntity<SmartThingsTokenResponse> resp = restTemplate.exchange(URI.create(tokenUri), HttpMethod.POST,
                req, SmartThingsTokenResponse.class);

        if (!resp.getStatusCode().is2xxSuccessful() || resp.getBody() == null) {
            throw new IllegalStateException("SmartThings token exchange failed: " + resp.getStatusCode());
        }
        return resp.getBody();
    }
}
