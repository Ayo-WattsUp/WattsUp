import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type { RecommendationResponse, ApiResponse } from "../../domain/Recommendation";

/**
 * 저장된 추천 관련 API 호출 함수들
 */
export const savedRecommendationApi = {
  /**
   * 저장된 추천 상세 조회 API
   * GET /api/v1/recommendations/saved?recId={recId}
   */
  async getSavedRecommendation(recId: number): Promise<ApiResponse<RecommendationResponse>> {
    console.log("🔍 저장된 추천 상세 조회 (실제 API):", recId);

    try {
      const response = await httpClient.get<ApiResponse<RecommendationResponse>>(
        "/api/v1/recommendations/saved",
        {
          params: { recId },
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`,
          },
        }
      );
      console.log("✅ 저장된 추천 상세 조회 성공:", response.data);
      console.log("📋 받아온 응답 데이터:", JSON.stringify(response.data, null, 2));
      return response.data;
    } catch (error: any) {
      console.error("❌ 저장된 추천 상세 조회 실패:", error);
      if (error.response) {
        console.error("📋 서버 응답:", error.response.data);
        console.error("📋 상태 코드:", error.response.status);
        console.error("📋 응답 헤더:", error.response.headers);
      } else if (error.request) {
        console.error("📋 요청 정보:", error.request);
      } else {
        console.error("📋 에러 메시지:", error.message);
      }
      console.error("📋 요청 URL:", `/api/v1/recommendations/saved?recId=${recId}`);
      throw error;
    }
  },
};