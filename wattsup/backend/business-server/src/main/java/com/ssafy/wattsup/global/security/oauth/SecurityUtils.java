// 현재 사용자 조회
package com.ssafy.wattsup.global.security.oauth;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {
    private SecurityUtils() {
    }

    public static Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof Map<?, ?> map) {
            Object val = map.get("userId");
            if (val instanceof Number num)
                return num.longValue();
            if (val instanceof String s)
                return Long.parseLong(s);
        }
        return null;
    }

    public static String getCurrentUserEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null)
            return null;
        Object principal = auth.getPrincipal();
        if (principal instanceof Map<?, ?> map) {
            Object val = map.get("email");
            return val != null ? val.toString() : null;
        }
        if (principal instanceof String s)
            return s;
        return null;
    }
}
