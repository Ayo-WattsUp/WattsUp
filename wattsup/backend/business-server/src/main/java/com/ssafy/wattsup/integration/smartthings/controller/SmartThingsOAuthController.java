package com.ssafy.wattsup.integration.smartthings.controller;

import java.io.IOException;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

import jakarta.servlet.http.HttpServletResponse;

@Controller
public class SmartThingsOAuthController {

    @GetMapping("/oauth2/authorization/smartthings-entry")
    public void start(HttpServletResponse res) throws IOException {
        // Spring Security 표준 엔드포인트로 위임
        res.sendRedirect("/oauth2/authorization/smartthings");
    }
}
