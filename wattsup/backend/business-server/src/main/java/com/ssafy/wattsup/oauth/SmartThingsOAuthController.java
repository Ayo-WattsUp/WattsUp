package com.ssafy.wattsup.oauth;

import com.ssafy.wattsup.config.SmartThingsProperties;
import com.ssafy.wattsup.subscription.SubscriptionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@RestController
@RequestMapping("/oauth")
@RequiredArgsConstructor
@Slf4j
public class SmartThingsOAuthController {

    private final SmartThingsProperties props;
    private final RestTemplate restTemplate;
    private final SubscriptionService subscriptionService;

    @GetMapping("/callback")
    public ResponseEntity<?> callback(@RequestParam("code") String code,
                                      @RequestParam("state") String state) {
        // TODO: state 검증
        Map<String, Object> token = exchangeCodeForToken(code);
        log.info("OAuth token acquired. expires_in={}s", token.get("expires_in"));
        return ResponseEntity.status(302).header("Location", "/success").build();
    }

    private Map<String, Object> exchangeCodeForToken(String code) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("code", code);
        form.add("client_id", props.getClientId());
        form.add("client_secret", props.getClientSecret());
        form.add("redirect_uri", props.getRedirectUri());

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);

        ResponseEntity<Map> resp = restTemplate.postForEntity(
                props.getOauthTokenUrl(),
                new HttpEntity<>(form, headers),
                Map.class
        );
        if (!resp.getStatusCode().is2xxSuccessful() || resp.getBody() == null) {
            throw new IllegalStateException("Failed to exchange token: " + resp.getStatusCode());
        }
        return resp.getBody();
    }
}
