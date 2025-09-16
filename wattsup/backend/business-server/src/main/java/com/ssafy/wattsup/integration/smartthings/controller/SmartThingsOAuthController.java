package com.ssafy.wattsup.integration.smartthings.controller;

import java.io.IOException;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.ssafy.wattsup.auth.service.TokenIssuer;
import com.ssafy.wattsup.global.security.oauth.CookieHelper;
import com.ssafy.wattsup.integration.smartthings.dto.response.SmartThingsTokenResponse;
import com.ssafy.wattsup.integration.smartthings.service.SmartThingsOAuthService;
import com.ssafy.wattsup.user.entity.UserEntity;
import com.ssafy.wattsup.user.repository.UserRepository;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@RestController
@Slf4j
@RequiredArgsConstructor
@Tag(name = "SmartThings OAuth", description = "SmartThings API")
public class SmartThingsOAuthController {

    private final SmartThingsOAuthService oAuthService;
    private final UserRepository userRepository;
    private final TokenIssuer tokenIssuer;
    private final CookieHelper cookieHelper;

    @Value("${app.oauth.success-redirect:/swagger-ui/index.html}")
    private String successRedirectUrl;

    /** 로컬 콜백: 배포 브릿지가 code/state를 그대로 넘겨줌 */
    @GetMapping("/smart/oauth/callback")
    @Transactional
    public void callback(
            @RequestParam("code") String code,
            @RequestParam(value = "state", required = false) String state,
            HttpServletResponse response) throws IOException {

        log.info("[LOCAL] OAuth callback: code={}, state={}", code, state);

        SmartThingsTokenResponse token = oAuthService.exchangeCode(code);
        log.info("[LOCAL] token received: type={}, expires_in={}", token.getTokenType(), token.getExpiresIn());

        String pseudoEmail = buildPseudoEmail(token.getAccessToken());
        String nickname = "SmartThings User";

        UserEntity user = userRepository.findByEmail(pseudoEmail)
                .orElseGet(() -> {
                    UserEntity u = new UserEntity();
                    u.setEmail(pseudoEmail);
                    u.setNickname(nickname);
                    return u;
                });

        user.setStAccessToken(token.getAccessToken());
        user.setStRefreshToken(token.getRefreshToken());
        userRepository.save(user);

        String jwt = tokenIssuer.issue(user.getUserId(), user.getEmail());
        cookieHelper.setAuthCookie(response, jwt);

        response.sendRedirect(successRedirectUrl);
    }

    private String buildPseudoEmail(String accessToken) {
        String head = Optional.ofNullable(accessToken).orElse("na");
        if (head.length() > 8)
            head = head.substring(0, 8);
        return "st-" + head + "@st.local";
    }
}
