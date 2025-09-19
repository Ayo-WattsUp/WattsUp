package com.ssafy.wattsup.global.security.oauth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletResponse;
import lombok.Setter;

@Component
public class CookieHelper {

    @Setter
    @Value("${security.jwt.cookie-name:WATTSUP_AUTH}")
    private String cookieName;

    @Setter
    @Value("${security.jwt.cookie-secure:true}")
    private boolean secure;

    @Setter
    @Value("${security.jwt.cookie-samesite:None}")
    private String sameSite;

    @Setter
    @Value("${security.jwt.ttl-seconds:604800}")
    private int ttlSeconds;

    public void setAuthCookie(HttpServletResponse res, String jwt) {
        Cookie cookie = new Cookie(cookieName, jwt);
        cookie.setHttpOnly(true);
        cookie.setSecure(secure);
        cookie.setPath("/");
        cookie.setMaxAge(ttlSeconds);
        res.addHeader("Set-Cookie", buildCookieHeader(cookie, sameSite));
    }

    private String buildCookieHeader(Cookie cookie, String sameSite) {
        StringBuilder sb = new StringBuilder();
        sb.append(cookie.getName()).append("=").append(cookie.getValue()).append(";");
        sb.append(" Path=").append(cookie.getPath()).append(";");
        if (cookie.getMaxAge() > 0) {
            sb.append(" Max-Age=").append(cookie.getMaxAge()).append(";");
        }
        if (cookie.getSecure())
            sb.append(" Secure;");
        sb.append(" HttpOnly;");
        if (sameSite != null)
            sb.append(" SameSite=").append(sameSite).append(";");
        return sb.toString();
    }
}
