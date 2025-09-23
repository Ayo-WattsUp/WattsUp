package com.ssafy.wattsup.common.response;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/**
 * API 공통 응답 래퍼
 * - 성공: success=true, data=payload
 * - 실패: success=false, error=ErrorResponse
 */
public final class ApiResponse<T> {

    private final boolean success;
    private final T data;
    private final Error error;

    private ApiResponse(boolean success, T data, Error error) {
        this.success = success;
        this.data = data;
        this.error = error;
    }

    /* ===== 정적 팩토리 (성공) ===== */
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, null);
    }

    public static <T> ResponseEntity<ApiResponse<T>> okEntity(T data) {
        return ResponseEntity.ok(ok(data));
    }

    public static <T> ResponseEntity<ApiResponse<T>> created(T data) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ok(data));
    }

    public static ResponseEntity<ApiResponse<Void>> noContent() {
        return ResponseEntity.status(HttpStatus.NO_CONTENT)
                .body(new ApiResponse<>(true, null, null));
    }

    /* ===== 정적 팩토리 (실패) ===== */
    public static ResponseEntity<ApiResponse<Void>> fail(HttpStatus status, String code, String message,
            String detail) {
        return ResponseEntity.status(status)
                .body(new ApiResponse<>(false, null, new Error(code, message, detail)));
    }

    /* ===== 게터 ===== */
    public boolean isSuccess() {
        return success;
    }

    public T getData() {
        return data;
    }

    public Error getError() {
        return error;
    }

    /* ===== 에러 페이로드 ===== */
    public static final class Error {
        private final String code;
        private final String message;
        private final String detail;

        public Error(String code, String message, String detail) {
            this.code = code;
            this.message = message;
            this.detail = detail;
        }

        public String getCode() {
            return code;
        }

        public String getMessage() {
            return message;
        }

        public String getDetail() {
            return detail;
        }
    }
}
