import { recommendationApi } from "../../infrastructure/api/recommendationApi";
import type {
  RecommendationResponse,
  ApiResponse,
} from "../../domain/Recommendation";

export class RecommendationService {
  /**
   * 추천 생성 - deviceId만 전송
   */
  async createRecommendation(
    userId: number,
    deviceId: number
  ): Promise<RecommendationResponse> {
    try {
      console.log(" 추천 생성 시도 중...", { userId, deviceId });

      const response = await recommendationApi.createRecommendation(deviceId);

      if (response.success) {
        console.log("✅ 추천 생성 성공!");
        return response.data;
      } else {
        throw new Error(response.error?.message || "추천 생성에 실패했습니다.");
      }
    } catch (error) {
      console.error("추천 생성 오류:", error);
      // 에러가 발생해도 목업 데이터 반환
      console.log("⚠️ API 실패, 목업 데이터 사용");
      return this.getMockRecommendationData(deviceId);
    }
  }

  /**
   * 목업 추천 데이터 생성
   */
  private getMockRecommendationData(deviceId: number): RecommendationResponse {
    console.log(" 목업 데이터 생성 중...", { deviceId });

    return {
      id: 9001,
      userId: 1,
      baseDeviceId: deviceId,
      product: {
        id: 323,
        category: "TV",
        externalCode: "35842712",
        name: "삼성전자 QLED KQ65QD60AFXKR",
        brand: "Samsung",
        price: 1046470,
        currency: "KRW",
        releaseDate: "2024-02-01",
        powerWatts: 170.0,
        specs: {
          display: "QLED",
          resolution: "4K UHD",
        },
        imageUrl:
          "https://img.danawa.com/prod_img/500000/712/842/img/35842712_1.jpg",
      },
      rationale: "전력 효율 15% 절감 효과",
      createdAt: "2025-09-15T10:00:00+09:00",
    };
  }

  /**
   * 내 추천 목록 조회 - API 실패 시 빈 배열 반환
   */
  async getMyRecommendations(): Promise<RecommendationResponse[]> {
    try {
      const response = await recommendationApi.getMyRecommendations();

      if (!response.success) {
        throw new Error(
          response.error?.message || "추천 목록 조회에 실패했습니다."
        );
      }

      return response.data;
    } catch (error) {
      console.error("추천 목록 조회 오류:", error);
      // 에러 시 빈 배열 반환
      console.log("⚠️ 추천 목록 조회 실패, 빈 배열 반환");
      return [];
    }
  }

  /**
   * 추천 상세 조회
   */
  async getRecommendationDetail(id: number): Promise<RecommendationResponse> {
    try {
      const response = await recommendationApi.getRecommendationDetail(id);

      if (!response.success) {
        throw new Error(
          response.error?.message || "추천 상세 조회에 실패했습니다."
        );
      }

      return response.data;
    } catch (error) {
      console.error("추천 상세 조회 오류:", error);
      throw error;
    }
  }
}
