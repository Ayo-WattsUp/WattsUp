package com.ssafy.wattsup.global.exception;

import org.springframework.http.HttpStatus;

/** 서비스 공통 에러 코드 정의 */
public enum ErrorCode {
    // 공통
    INTERNAL_SERVER_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "C001", "서버 내부 오류"),
    BAD_REQUEST(HttpStatus.BAD_REQUEST, "C002", "잘못된 요청"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "C003", "인증 실패"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "C004", "권한이 없습니다"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "C005", "리소스를 찾을 수 없습니다"),
    CONFLICT(HttpStatus.CONFLICT, "C006", "요청 충돌/중복"),

    // 사용자(집) 도메인
    USER_NOT_FOUND(HttpStatus.NOT_FOUND, "U001", "사용자를 찾을 수 없습니다"),
    DUPLICATE_USER(HttpStatus.CONFLICT, "U002", "이미 존재하는 사용자입니다"),

    // 기기 도메인
    DEVICE_NOT_FOUND(HttpStatus.NOT_FOUND, "D001", "기기를 찾을 수 없습니다"),
    DEVICE_SYNC_FAILED(HttpStatus.BAD_GATEWAY, "D002", "SmartThings 동기화 실패"),

    // 인증/OAuth
    OAUTH_PROVIDER_MISMATCH(HttpStatus.BAD_REQUEST, "A001", "OAuth 공급자 불일치"),
    TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "A002", "토큰 만료"),

    // 추천/분석
    RECOMMENDATION_FAILED(HttpStatus.INTERNAL_SERVER_ERROR, "R001", "추천 생성 실패");

    private final HttpStatus status;
    private final String code;
    private final String message;

    ErrorCode(HttpStatus status, String code, String message) {
        this.status = status;
        this.code = code;
        this.message = message;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }

    public String getMessage() {
        return message;
    }
}
