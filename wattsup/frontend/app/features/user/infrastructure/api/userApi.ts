import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import axios from "axios";

import {
  createMockSmartThingsCallbackResponse,
  simulateSmartThingsCallbackDelay,
  mockSmartThingsOAuthScenarios,
} from "../../../../shared/data/mockDataUser";

// 유저 전용 HTTP 클라이언트 (다른 서버 사용)
const userHttpClient = axios.create({
  baseURL: "https://j13a201a.p.ssafy.io",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});
import type {
  SetUserInfoRequestDto,
  UpdateUserRequestDto,
  UpdateProfileRequestDto,
  UserResponseDto,
  ProfileResponseDto,
  ApiUserResponseDto,
  SmartThingsOAuthResponseDto,
  SmartThingsOAuthCallbackResponseDto,
  AccessTokenRequestDto,
  AccessTokenResponseDto,
} from "../dto/UserDto";

interface ApiResponse<T> {
  success: boolean;
  message: string;
  result: T;
}

interface ProfileApiResponse<T> {
  success: boolean;
  data: T;
}

// 목업 데이터
const mockProfileData: ProfileResponseDto = {
  id: 17,
  houseName: "우리집",
  houseCode: "H09Z2K",
  email: "house@example.com",
  profileImageUrl: "https://s3.amazonaws.com/bucket/profile.png",
  householdMembers: 1,
  timezone: "Asia/Seoul",
  createdAt: "2025-08-01T10:21:33+09:00",
  updatedAt: "2025-09-01T09:02:11+09:00",
};

/**
 * 사용자 관련 API 호출 함수들
 */
export const userApi = {
  /**
   * 로그아웃 API
   * POST /auth/logout
   */
  async logout(): Promise<void> {
    await httpClient.post("/api/v1/auth/logout");
  },

  /**
   * 연결 코드로 로그인 API
   * POST /api/v1/auth/connection-login
   */
  async connectionLogin(connectionCode: string): Promise<{
    success: boolean;
    data: { cookieSet: boolean };
    error: null;
  }> {
    const response = await httpClient.post("/api/v1/auth/connection-login", {
      connectionCode,
    });
    return response.data;
  },

  /**
   * 현재 사용자 정보 조회 API
   * GET /auth/me
   */
  getCurrentUser: async (): Promise<ApiResponse<UserResponseDto>> => {
    const response = await userHttpClient.get<ApiResponse<UserResponseDto>>(
      "/api/v1/users/me",
      {
        headers: {
          Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`,
        },
      }
    );
    return response.data;
  },

  /**
   * 현재 사용자 프로필 정보 조회 API
   * GET /api/v1/users/me
   */
  getCurrentProfile: async (): Promise<
    ProfileApiResponse<ProfileResponseDto>
  > => {
    try {
      // 실제 API 호출
      const response = await userHttpClient.get("/api/v1/users/me", {
        headers: {
          Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`,
        },
      });
      const apiData: ApiUserResponseDto = response.data.data;

      // API 데이터를 UI용 데이터로 변환 (하우스 코드만 하드코딩)
      const profileData: ProfileResponseDto = {
        id: apiData.userId,
        houseName: apiData.nickname,
        houseCode: "ABC123", // 하드코딩
        email: apiData.email,
        profileImageUrl: apiData.profileImgUrl || "", // API에서 받은 값 사용
        householdMembers: apiData.householdMembers || 1, // API에서 받은 값 사용, 기본값 1
        timezone: "Asia/Seoul", // 하드코딩
        createdAt: apiData.createdAt,
        updatedAt: apiData.updatedAt,
      };

      return {
        success: true,
        data: profileData,
      };
    } catch (error) {
      // API 실패 시 목업 데이터 반환
      console.log("API 호출 실패, 목업 데이터 사용:", error);
      return {
        success: true,
        data: mockProfileData,
      };
    }
  },

  /**
   * 프로필 정보 업데이트 API
   * POST /api/v1/users/me
   */
  updateProfile: async (
    profileData: UpdateProfileRequestDto
  ): Promise<ProfileApiResponse<ProfileResponseDto>> => {
    try {
      // 실제 API 호출
      const response = await userHttpClient.post(
        "/api/v1/users/me",
        profileData,
        {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`,
          },
        }
      );
      const apiData: ApiUserResponseDto = response.data.data;

      // API 데이터를 UI용 데이터로 변환
      const updatedProfileData: ProfileResponseDto = {
        id: apiData.userId,
        houseName: apiData.nickname,
        houseCode: "ABC123", // 하드코딩
        email: apiData.email,
        profileImageUrl: apiData.profileImgUrl || "",
        householdMembers: apiData.householdMembers || 1, // API에서 받은 값 사용, 기본값 1
        timezone: "Asia/Seoul", // 하드코딩
        createdAt: apiData.createdAt,
        updatedAt: apiData.updatedAt,
      };

      return {
        success: true,
        data: updatedProfileData,
      };
    } catch (error) {
      // API 실패 시 현재 데이터 반환 (임시)
      console.log("프로필 업데이트 실패, 목업 데이터 사용:", error);
      return {
        success: false,
        data: mockProfileData,
      };
    }
  },

  // 추가 정보 입력
  setUserInfo: async (
    userData: SetUserInfoRequestDto
  ): Promise<ApiResponse<UserResponseDto>> => {
    const response = await httpClient.post<ApiResponse<UserResponseDto>>(
      "/api/v1/users/me",
      userData
    );
    return response.data;
  },

  /**
   * 토큰 갱신 API
   * POST /auth/refresh
   */
  async refreshToken(): Promise<boolean> {
    const response = await httpClient.post<Promise<void>>(
      "/api/v1/auth/refresh"
    );
    if (response.status === 200) {
      return true;
    }
    return false;
  },

  /**
   * 사용자 목록 조회 API (관리자 전용)
   * GET /users
   */
  async getUsers(params?: {
    role?: "user" | "admin";
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<{
    data: UserResponseDto[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  }> {
    const response = await httpClient.get("/users", { params });
    return response.data;
  },

  /**
   * 특정 사용자 조회 API
   * GET /users/:id
   */
  async getUser(userId: string): Promise<UserResponseDto> {
    const response = await httpClient.get<UserResponseDto>(`/users/${userId}`);
    return response.data;
  },

  /**
   * 사용자 정보 업데이트 API
   * PUT /users/:id
   */
  async updateUser(
    userId: string,
    userData: UpdateUserRequestDto
  ): Promise<UserResponseDto> {
    const response = await httpClient.put<UserResponseDto>(
      `/users/${userId}`,
      userData
    );
    return response.data;
  },

  /**
   * 사용자 삭제 API (관리자 전용)
   * DELETE /users/:id
   */
  async deleteUser(userId: string): Promise<void> {
    await httpClient.delete(`/users/${userId}`);
  },

  /**
   * SmartThings OAuth2 로그인 시작 API
   * GET /smart/signup
   * @returns SmartThings 로그인 페이지 리다이렉트 URL
   */
  async startSmartThingsLogin(): Promise<SmartThingsOAuthResponseDto> {
    // OAuth 로그인은 브라우저 리다이렉트로 처리
    const oauthUrl = "https://j13a201a.p.ssafy.io/smart/signup";
    window.location.href = oauthUrl;

    // 임시 응답 반환 (실제로는 페이지가 리다이렉트됨)
    return {
      success: true,
      redirectUrl: oauthUrl,
      message: "SmartThings 로그인 페이지로 리다이렉트 중..."
    };
  },

  /**
   * SmartThings OAuth2 콜백 처리 API
   * GET /smart/oauth/redirect
   * @param code ST 인증 서버가 발급한 Authorization Code
   * @param state 요청 시 전달된 state 값 (optional)
   * @param useMock Mock 데이터 사용 여부 (기본값: false)
   */
  async handleSmartThingsCallback(
    code: string,
    state?: string,
    useMock: boolean = false
  ): Promise<SmartThingsOAuthCallbackResponseDto> {
    if (useMock) {
      // Mock 데이터 사용 - 실제 API 호출 시뮬레이션
      console.log("Mock 데이터 사용: SmartThings OAuth 콜백 처리");
      await simulateSmartThingsCallbackDelay(1000); // 1초 지연

      // 다양한 시나리오 테스트
      if (code === "success-code-123") {
        return mockSmartThingsOAuthScenarios.success.response;
      } else if (code === "no-state-code-789") {
        return mockSmartThingsOAuthScenarios.noState.response;
      } else if (code === "error-code-999") {
        return mockSmartThingsOAuthScenarios.failure.response;
      }

      // 기본 mock 응답 생성
      return createMockSmartThingsCallbackResponse(code, state, false);
    }

    // 실제 API 호출
    const params = new URLSearchParams({ code });
    if (state) {
      params.append("state", state);
    }

    // 프록시를 통해 호출 (localhost:5173/smart/oauth/redirect -> j13a201a.p.ssafy.io/smart/oauth/redirect)
    const response = await axios.get<{
      success: boolean;
      data: {
        authorizationCode: string;
        state?: string;
      };
    }>(`/smart/oauth/redirect?${params.toString()}`, {
      withCredentials: true
    });

    // 백엔드 응답을 프론트엔드 형식에 맞게 변환
    return {
      success: response.data.success,
      message: response.data.success ? "OAuth 콜백 처리 성공" : "OAuth 콜백 처리 실패",
      authorizationCode: response.data.data.authorizationCode,
      state: response.data.data.state,
    };
  },

  /**
   * SmartThings OAuth2 콜백 테스트 함수들
   * Mock 데이터를 사용한 다양한 시나리오 테스트
   */
  testSmartThingsCallback: {
    /**
     * 성공 시나리오 테스트
     */
    async testSuccessScenario(): Promise<SmartThingsOAuthCallbackResponseDto> {
      return userApi.handleSmartThingsCallback(
        "success-code-123",
        "success-state-456",
        true
      );
    },

    /**
     * State 없는 시나리오 테스트
     */
    async testNoStateScenario(): Promise<SmartThingsOAuthCallbackResponseDto> {
      return userApi.handleSmartThingsCallback(
        "no-state-code-789",
        undefined,
        true
      );
    },

    /**
     * 실패 시나리오 테스트
     */
    async testFailureScenario(): Promise<SmartThingsOAuthCallbackResponseDto> {
      return userApi.handleSmartThingsCallback(
        "error-code-999",
        "error-state-999",
        true
      );
    },

    /**
     * 커스텀 시나리오 테스트
     */
    async testCustomScenario(
      code: string,
      state?: string
    ): Promise<SmartThingsOAuthCallbackResponseDto> {
      return userApi.handleSmartThingsCallback(code, state, true);
    },
  },

  /**
   * 액세스 토큰 발급 API
   * POST /smart/auth/token
   * @param authorizationCode ST 콜백에서 받은 코드
   * @param redirectUri 콜백 URI (선택사항)
   * @param codeVerifier PKCE 코드 검증 값 (선택사항)
   */
  async issueAccessToken(
    authorizationCode: string,
    redirectUri?: string,
    codeVerifier?: string
  ): Promise<{
    success: boolean;
    data: {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      tokenType: string;
    };
  }> {
    const requestData: AccessTokenRequestDto = {
      authorizationCode,
      ...(redirectUri && { redirectUri }),
      ...(codeVerifier && { codeVerifier }),
    };

    // 프록시를 통해 호출
    const response = await axios.post<{
      success: boolean;
      data: {
        accessToken: string;
        refreshToken: string;
        expiresIn: number;
        tokenType: string;
      };
    }>("/smart/auth/token", requestData, {
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });

    return response.data;
  },

  /**
   * 조직 코드 검증 API
   */
  async verifyOrganizationCode({
    userInputCode,
  }: {
    userInputCode: string;
  }): Promise<{ success: boolean; data: { isValid: boolean } }> {
    try {
      const response = await userHttpClient.post<{
        success: boolean;
        data: { isValid: boolean };
      }>(
        "/api/v1/user/verify-organization-code",
        { userInputCode },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("조직 코드 검증 실패:", error);
      return { success: false, data: { isValid: false } };
    }
  },
};
