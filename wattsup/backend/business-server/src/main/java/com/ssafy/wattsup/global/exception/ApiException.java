package com.ssafy.wattsup.global.exception;

/**
 * 도메인 서비스 계층에서 던지는 런타임 예외
 * - ErrorCode 를 반드시 포함
 * - detailMessage 로 추가 맥락 전달
 */
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;

    public ApiException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
    }

    public ApiException(ErrorCode errorCode, String detailMessage) {
        super(detailMessage);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
