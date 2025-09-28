import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type { ApiResponse } from "../../../../shared/infrastructure/api/httpClient";

// 제품 정보 응답 타입 정의
export interface ProductInfo {
  productId: number;
  category: string;
  externalCode: string;
  productName: string;
  brand: string;
  price: number;
  currency: string;
  releaseDate: string;
  powerWatts: number;
  imageUrl: string;
  specificationsJson: string;
}

export const productApi = {
  /**
   * 제품 정보 조회 API
   * GET /api/v1/products/{productId}
   */
  async getProductInfo(productId: number): Promise<ApiResponse<ProductInfo>> {
    console.log("🔍 제품 정보 조회 API 호출:", productId);

    try {
      const response = await httpClient.get<ApiResponse<ProductInfo>>(
        `/api/v1/products/${productId}`
      );

      console.log("✅ 제품 정보 조회 성공:", response.data);
      console.log("🔍 응답 구조 확인:", {
        fullResponse: response,
        responseData: response.data,
        responseDataType: typeof response.data,
        hasResult: "result" in response.data,
        hasData: "data" in response.data,
        keys: Object.keys(response.data || {}),
      });
      return response.data;
    } catch (error: any) {
      console.error("❌ 제품 정보 조회 실패:", error);
      if (error.response) {
        console.error("📋 서버 응답:", error.response.data);
        console.error("📋 상태 코드:", error.response.status);
      }
      throw error;
    }
  },
};
