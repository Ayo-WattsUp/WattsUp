package com.ssafy.wattsup.common.util;

import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;

import com.ssafy.wattsup.global.exception.ApiException;
import com.ssafy.wattsup.global.exception.ErrorCode;
import com.ssafy.wattsup.user.entity.UserEntity;

public final class SecurityUtil {

    private SecurityUtil() {
    }

    /** 현재 로그인 사용자의 userId를 반환. 없으면 401 */
    public static Long getCurrentUserIdOrThrow() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "인증이 필요합니다.");
        }

        Object principal = auth.getPrincipal();

        // 1) 커스텀 Principal이 UserEntity인 경우
        if (principal instanceof UserEntity ue) {
            return ue.getUserId();
        }

        // 2) UserDetails 사용 시 details나 principal에 userId가 담긴 경우를 유연하게 처리
        if (principal instanceof UserDetails) {
            Object details = auth.getDetails();
            Long fromDetails = tryExtractUserId(details);
            if (fromDetails != null)
                return fromDetails;
        }

        // 3) JWT 필터에서 principal을 Map으로 두는 구현일 수도 있음
        Long fromPrincipal = tryExtractUserId(principal);
        if (fromPrincipal != null)
            return fromPrincipal;

        // 4) details쪽에서도 한 번 더 시도
        Long fromDetails = tryExtractUserId(auth.getDetails());
        if (fromDetails != null)
            return fromDetails;

        // 끝까지 못 찾으면 401
        throw new ApiException(ErrorCode.UNAUTHORIZED, "인증 정보에 userId가 없습니다.");
    }

    @SuppressWarnings("unchecked")
    private static Long tryExtractUserId(Object src) {
        if (src == null)
            return null;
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
        }
        return null;
    }
}
