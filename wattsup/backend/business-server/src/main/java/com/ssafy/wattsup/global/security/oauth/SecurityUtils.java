package com.ssafy.wattsup.global.security.oauth;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;

/**
 * SecurityContext에서 현재 사용자 정보를 꺼내는 유틸리티(단일 소스).
 * - 기존 SecurityUtils의 간단 getter + SecurityUtil의 방어적 추출/OrThrow를 통합.
 */
public final class SecurityUtils {

    private SecurityUtils() {
    }

    /** nullable: 없으면 null 반환 */
    public static Long getCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated())
            return null;

        // 1) principal 우선
        Long fromPrincipal = tryExtractUserId(auth.getPrincipal());
        if (fromPrincipal != null)
            return fromPrincipal;

        // 2) details 보조
        Long fromDetails = tryExtractUserId(auth.getDetails());
        if (fromDetails != null)
            return fromDetails;

        return null;
    }

    /** 없으면 401 던짐 */
    public static Long getCurrentUserIdOrThrow() {
        Long userId = getCurrentUserId();
        if (userId == null) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "인증 정보에 userId가 없습니다.");
        }
        return userId;
    }

    /** nullable: 없으면 null */
    public static String getCurrentUserEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated())
            return null;

        // principal에서 먼저
        String email = tryExtractEmail(auth.getPrincipal());
        if (email != null)
            return email;

        // details 보조
        return tryExtractEmail(auth.getDetails());
    }

    @SuppressWarnings("unchecked")
    private static Long tryExtractUserId(Object src) {
        if (src == null)
            return null;

        // Map 기반(principal을 Map으로 세팅한 JwtAuthenticationFilter 패턴)
        if (src instanceof Map<?, ?> map) {
            Object v = map.get("userId");
            if (v instanceof Number n)
                return n.longValue();
            if (v instanceof String s) {
                try {
                    return Long.parseLong(s);
                } catch (NumberFormatException ignore) {
                }
            }
            return null;
        }

        // UserDetails 커스텀 구현에서 getUsername()을 userId로 쓰는 경우 방어
        if (src instanceof UserDetails ud) {
            String u = ud.getUsername();
            if (u != null) {
                try {
                    return Long.parseLong(u);
                } catch (NumberFormatException ignore) {
                }
            }
            // 필요하면 ud.getAuthorities()/getPassword() 등으로도 확장 가능
        }

        // 그 외 String principal로 userId를 담는 경우
        if (src instanceof String s) {
            try {
                return Long.parseLong(s);
            } catch (NumberFormatException ignore) {
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private static String tryExtractEmail(Object src) {
        if (src == null)
            return null;

        if (src instanceof Map<?, ?> map) {
            Object v = map.get("email");
            return v != null ? v.toString() : null;
        }
        if (src instanceof UserDetails ud) {
            // 커스텀 UserDetails가 email을 username으로 쓰는 케이스 호환
            return ud.getUsername();
        }
        if (src instanceof String s) {
            return s;
        }
        return null;
    }
}
