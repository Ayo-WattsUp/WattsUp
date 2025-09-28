import axios, { HttpStatusCode } from "axios";
import { UserService } from "../../../features/user/application/services/UserService";
import { useUserStore } from "../../../presentation/stores/userStore";
import { DEFAULT_API_URL } from "../../constants/url";
import { getJWTFromCookie } from "../../utils/cookieUtils";

// JWT 토큰을 쿠키에서 가져오는 함수
const getAuthToken = (): string | null => {
  return getJWTFromCookie();
};

// 공통 API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error: string | null;
}

// 임시로 CORS 우회를 위해 직접 API URL 사용
const baseUrl = import.meta.env.DEV ? "" : DEFAULT_API_URL; // 개발 환경에서는 프록시 사용

// 디버깅용 로그
console.log(
  "🔧 VITE_USE_PROXY:",
  (import.meta as { env?: { VITE_USE_PROXY?: string } }).env?.VITE_USE_PROXY
);
console.log("🔧 baseUrl:", baseUrl);

// Vite Proxy를 사용하지 않을 경우에는 Base URL을 여기서 설정
// 사용할 경우 Vite config(`vite.config.ts`)에서 설정
export const httpClient = axios.create({
  baseURL: baseUrl,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  // 기본적으로 쿠키 포함
  withCredentials: true,
});

// 요청 인터셉터
httpClient.interceptors.request.use(
  (config) => {
    // 모든 API에서 withCredentials를 true로 유지 (쿠키 포함)
    // SmartThings API도 쿠키가 필요할 수 있으므로 true로 설정
    config.withCredentials = true;

    // 쿠키 또는 localStorage에서 JWT 토큰을 가져와서 Authorization 헤더에 추가
    const token = getAuthToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    // HttpOnly 쿠키는 자동으로 포함되므로 로그 제거

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 응답 인터셉터
httpClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // 라우트 보호 해제됨 - 모든 라우트에 자유롭게 접근 가능

    // 401 에러이고, 재시도하지 않은 요청인 경우
    if (
      error.response?.status === HttpStatusCode.Unauthorized &&
      !originalRequest._retry
    ) {
      // refresh 요청 자체는 인터셉터에서 제외하여 무한 루프 방지
      // refresh 요청이 실패했으면 그냥 끝인 거임
      if (originalRequest.url?.includes("/auth/refresh")) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      const userStore = useUserStore.getState();

      try {
        if (userStore.user && userStore.isAuthenticated) {
          // UserService를 통해 토큰 갱신 시도
          const userService = UserService.getInstance();
          const refreshSuccess = await userService.refreshToken();

          if (refreshSuccess) {
            // 토큰 갱신 성공 시 원래 요청 재시도
            return httpClient(originalRequest);
          } else {
            // Refresh Token도 만료된 경우 사용자 정보만 삭제
            userStore.removeUser();
            return Promise.reject(new Error("Refresh token expired"));
          }
        } else {
          // 사용자 정보가 없는 경우
          return Promise.reject(new Error("User not authenticated"));
        }
      } catch (refreshError) {
        // 토큰 갱신 중 오류 발생 시 사용자 정보만 삭제
        userStore.removeUser();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
