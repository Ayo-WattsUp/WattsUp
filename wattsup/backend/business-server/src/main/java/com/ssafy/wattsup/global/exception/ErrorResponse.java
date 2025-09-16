package com.ssafy.wattsup.global.exception;

/**
 * 실패 시 클라이언트로 내려갈 에러 DTO (ApiResponse.error 에 매핑)
 */
public record ErrorResponse(
        int status,
        String code,
        String message,
        String detail) {
    public static ErrorResponse of(ErrorCode errorCode, String detail) {
        return new ErrorResponse(
                errorCode.getStatus().value(),
                errorCode.getCode(),
                errorCode.getMessage(),
                detail);
    }
}
