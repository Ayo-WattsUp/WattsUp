import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  RecommendationResponse,
  ApiResponse,
} from "../../domain/Recommendation";

export const recommendationApi = {
  /**
   * 추천 생성 API - deviceId만 body에 전송
   * POST /api/v1/recommendations/run
   * Body: { deviceId: number }
   */
  async createRecommendation(
    deviceId: number
  ): Promise<ApiResponse<RecommendationResponse>> {
    const url = `/api/v1/recommendations/run`;
    const body = { deviceId };

    console.log("🚀 추천 생성 API 호출:", {
      url,
      body,
      method: "POST",
    });

    const response = await httpClient.post<ApiResponse<RecommendationResponse>>(
      url,
      body
    );

    console.log("✅ 추천 생성 API 응답:", response.data);
    return response.data;
  },

  /**
   * 내 추천 목록 조회 API
   * GET /api/v1/recommendations/my
   */
  async getMyRecommendations(): Promise<ApiResponse<RecommendationResponse[]>> {
    console.log("🚀 추천 목록 조회 API 호출");

    const response = await httpClient.get<
      ApiResponse<RecommendationResponse[]>
    >("/api/v1/recommendations/my");

    console.log("✅ 추천 목록 조회 API 응답:", response.data);
    return response.data;
  },

  /**
   * 추천 상세 조회 API
   * GET /api/v1/recommendations/{id}
   */
  async getRecommendationDetail(
    id: number
  ): Promise<ApiResponse<RecommendationResponse>> {
    const response = await httpClient.get<ApiResponse<RecommendationResponse>>(
      `/api/v1/recommendations/${id}`
    );
    return response.data;
  },
};
