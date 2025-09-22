// 임시 httpClient 구현 (개발용)
interface HttpClient {
  get: (url: string) => Promise<{ data: any }>;
  post: (url: string, data?: any) => Promise<{ data: any }>;
  put: (url: string, data?: any) => Promise<{ data: any }>;
  delete: (url: string) => Promise<{ data: any }>;
}

// 임시 mock 구현 - 실제 API 구현 전까지 사용
export const httpClient: HttpClient = {
  get: async (url: string) => {
    console.log(`Mock GET request to: ${url}`);
    return { data: {} };
  },
  post: async (url: string, data?: any) => {
    console.log(`Mock POST request to: ${url}`, data);
    return { data: {} };
  },
  put: async (url: string, data?: any) => {
    console.log(`Mock PUT request to: ${url}`, data);
    return { data: {} };
  },
  delete: async (url: string) => {
    console.log(`Mock DELETE request to: ${url}`);
    return { data: {} };
  },
};

// 공통 API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  result: T;
}
