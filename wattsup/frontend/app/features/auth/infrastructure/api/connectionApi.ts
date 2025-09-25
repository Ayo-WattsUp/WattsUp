import { httpClient } from "../../../../shared/infrastructure/api/httpClient";

export interface CodeIssueResponse {
  connectionCode: string;
}

export interface ConnectionLoginRequest {
  connectionCode: string;
}

export interface ConnectionLoginResponse {
  success: boolean;
  data: {
    cookieSet: boolean;
    token?: string; // 임시: 서버가 쿠키 대신 토큰을 응답으로 보낼 경우
  };
  error: null | object;
}

/**
 * 연결 관련 API 호출 함수들
 */
export const connectionApi = {
  /**
   * 연결 코드 발급 API
   * GET /smart/auth/code?locationId={locationId}
   */
  async issueConnectionCode(locationId: string): Promise<CodeIssueResponse> {
    console.log("🔑 연결 코드 발급 API 요청 시작");
    console.log("📋 요청 locationId:", locationId);
    console.log("📋 요청 URL: /smart/auth/code");
    console.log("🍪 요청 전 쿠키:", document.cookie);

    try {
      console.log("🔄 httpClient.get 호출 중...");
      const response = await httpClient.get<CodeIssueResponse>(
        "/smart/auth/code",
        {
          params: { locationId },
        }
      );
      console.log("✅ 연결 코드 발급 API 성공");
      console.log("📋 응답 상태:", response.status);
      console.log("📋 응답 헤더:", response.headers);
      console.log("📋 응답 데이터:", response.data);
      console.log("🔑 발급된 연결코드:", response.data.connectionCode);
      console.log("🍪 응답 후 쿠키:", document.cookie);

      return response.data;
    } catch (error) {
      console.error("❌ 연결 코드 발급 API 실패:", error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response: { data: unknown; status: number; headers: unknown } };
        console.error("📋 에러 상태:", axiosError.response.status);
        console.error("📋 에러 헤더:", axiosError.response.headers);
        console.error("📋 에러 데이터:", axiosError.response.data);
      }
      throw error;
    }
  },

  /**
   * 연결 로그인 API
   * POST /api/v1/auth/connection-login
   */
  async connectionLogin(connectionCode: string): Promise<ConnectionLoginResponse> {
    console.log("🔐 연결 로그인 API 요청 시작");
    console.log("📋 요청 connectionCode:", connectionCode);
    console.log("📋 요청 URL: /api/v1/auth/connection-login");
    console.log("🍪 요청 전 쿠키:", document.cookie);

    const requestBody: ConnectionLoginRequest = {
      connectionCode,
    };
    console.log("📋 요청 바디:", requestBody);

    try {
      console.log("🔄 httpClient.post 호출 중...");
      const response = await httpClient.post<ConnectionLoginResponse>(
        "/api/v1/auth/connection-login",
        requestBody,
        {
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true,
        }
      );
      console.log("✅ 연결 로그인 API 성공");
      console.log("📋 응답 상태:", response.status);
      console.log("📋 응답 헤더:", response.headers);
      console.log("📋 Set-Cookie 헤더:", response.headers['set-cookie']);
      console.log("📋 응답 데이터:", response.data);
      console.log("🍪 쿠키 설정 상태:", response.data.data.cookieSet);
      console.log("🔑 응답에 포함된 토큰:", response.data.data.token || "없음");
      console.log("🍪 응답 후 쿠키:", document.cookie);

      return response.data;
    } catch (error: unknown) {
      console.error("❌ 연결 로그인 API 실패:", error);
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response: { data: unknown; status: number; headers: unknown } };
        console.error("📋 에러 상태:", axiosError.response.status);
        console.error("📋 에러 헤더:", axiosError.response.headers);
        console.error("📋 에러 데이터:", axiosError.response.data);
      }
      throw error;
    }
  },
};