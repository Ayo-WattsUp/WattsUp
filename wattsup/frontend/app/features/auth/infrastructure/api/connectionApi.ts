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
    console.log("🔑 연결 코드 발급 요청:", locationId);

    try {
      const response = await httpClient.get<CodeIssueResponse>(
        "/smart/auth/code",
        {
          params: { locationId },
        }
      );
      console.log("✅ 연결 코드 발급 성공:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ 연결 코드 발급 실패:", error);
      throw error;
    }
  },

  /**
   * 연결 로그인 API
   * POST /api/v1/auth/connection-login
   */
  async connectionLogin(connectionCode: string): Promise<ConnectionLoginResponse> {
    console.log("🔐 연결 로그인 요청:", connectionCode);

    const requestBody: ConnectionLoginRequest = {
      connectionCode,
    };

    try {
      const response = await httpClient.post<ConnectionLoginResponse>(
        "/api/v1/auth/connection-login",
        requestBody,
        {
          headers: {
            "Content-Type": "application/json",
          },
          // 쿠키 설정을 위해 credentials 포함
          withCredentials: true,
        }
      );
      console.log("✅ 연결 로그인 성공:", response.data);
      console.log("🍪 쿠키 설정 상태:", response.data.data.cookieSet);
      return response.data;
    } catch (error: any) {
      console.error("❌ 연결 로그인 실패:", error);
      if (error.response) {
        console.error("📋 서버 응답:", error.response.data);
        console.error("📋 상태 코드:", error.response.status);
      }
      throw error;
    }
  },
};