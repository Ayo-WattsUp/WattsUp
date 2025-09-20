interface HttpClient {
  get: (url: string, options?: RequestOptions) => Promise<{ data: any }>;
  post: (url: string, data?: any, options?: RequestOptions) => Promise<{ data: any }>;
  put: (url: string, data?: any, options?: RequestOptions) => Promise<{ data: any }>;
  delete: (url: string, options?: RequestOptions) => Promise<{ data: any }>;
}

interface RequestOptions {
  headers?: Record<string, string>;
}

const BASE_URL = 'https://j13a201.p.ssafy.io';

// 하드코딩된 토큰 (임시)
const HARDCODED_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac';

export const httpClient: HttpClient = {
  get: async (url: string, options?: RequestOptions) => {
    const response = await fetch(`${BASE_URL}${url}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HARDCODED_TOKEN}`,
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return { data };
  },

  post: async (url: string, data?: any, options?: RequestOptions) => {
    const response = await fetch(`${BASE_URL}${url}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HARDCODED_TOKEN}`,
        ...options?.headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const responseData = await response.json();
    return { data: responseData };
  },

  put: async (url: string, data?: any, options?: RequestOptions) => {
    const response = await fetch(`${BASE_URL}${url}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HARDCODED_TOKEN}`,
        ...options?.headers,
      },
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const responseData = await response.json();
    return { data: responseData };
  },

  delete: async (url: string, options?: RequestOptions) => {
    const response = await fetch(`${BASE_URL}${url}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${HARDCODED_TOKEN}`,
        ...options?.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const responseData = await response.json();
    return { data: responseData };
  },
};

// 공통 API 응답 타입
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  result: T;
}
