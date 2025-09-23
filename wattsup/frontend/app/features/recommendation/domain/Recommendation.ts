// API 응답에 맞는 타입 정의
export interface Product {
  id: number;
  category: string;
  externalCode: string;
  name: string;
  brand: string;
  price: number;
  currency: string;
  releaseDate: string;
  powerWatts: number;
  specs: {
    [key: string]: string;
  };
  imageUrl: string;
}

export interface RecommendationResponse {
  id: number;
  userId: number;
  baseDeviceId: number;
  product: Product;
  rationale: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: {
    code: string;
    message: string;
    detail: string;
  };
}

// 추천 생성 요청 타입 (URL 파라미터용)
export interface CreateRecommendationRequest {
  userId: number;
  deviceId: number;
}
