package com.ssafy.wattsup.global.exception;

import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.BindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.ssafy.wattsup.common.response.ApiResponse;

/**
 * 전역 예외 처리기
 * - 항상 ApiResponse 형식으로 응답
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse<Void>> handleApiException(ApiException ex) {
        ErrorCode ec = ex.getErrorCode();
        return ApiResponse.fail(ec.getStatus(), ec.getCode(), ec.getMessage(), ex.getMessage());
    }

    @ExceptionHandler({ MethodArgumentNotValidException.class, BindException.class })
    public ResponseEntity<ApiResponse<Void>> handleValidationException(Exception ex) {
        String detail;
        if (ex instanceof MethodArgumentNotValidException manve) {
            detail = manve.getBindingResult().getFieldErrors().stream()
                    .map(err -> err.getField() + " " + (err.getDefaultMessage() == null ? "" : err.getDefaultMessage()))
                    .collect(Collectors.joining(", "));
        } else if (ex instanceof BindException be) {
            detail = be.getBindingResult().getFieldErrors().stream()
                    .map(err -> err.getField() + " " + (err.getDefaultMessage() == null ? "" : err.getDefaultMessage()))
                    .collect(Collectors.joining(", "));
        } else {
            detail = "요청 값이 올바르지 않습니다.";
        }
        return ApiResponse.fail(ErrorCode.BAD_REQUEST.getStatus(), ErrorCode.BAD_REQUEST.getCode(),
                ErrorCode.BAD_REQUEST.getMessage(), detail);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex) {
        return ApiResponse.fail(ErrorCode.FORBIDDEN.getStatus(), ErrorCode.FORBIDDEN.getCode(),
                ErrorCode.FORBIDDEN.getMessage(), ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGeneric(Exception ex) {
        // 운영에서는 스택트레이스 로깅 필수
        return ApiResponse.fail(HttpStatus.INTERNAL_SERVER_ERROR, ErrorCode.INTERNAL_SERVER_ERROR.getCode(),
                ErrorCode.INTERNAL_SERVER_ERROR.getMessage(), ex.getMessage());
    }
}
