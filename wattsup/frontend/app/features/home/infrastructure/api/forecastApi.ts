import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type { ForecastResponseDto } from "../dto/ForecastDto";

/**
 * 예측 관련 API 호출 함수들
 */
export const forecastApi = {
  /**
   * 예측 데이터 조회 API
   * GET /api/v1/forecasts?houseId={houseId}
   */
  async getForecasts(houseId: string): Promise<ForecastResponseDto> {
    console.log("🔮 예측 데이터 조회 (실제 API):", houseId);

    try {
      const response = await httpClient.get<ForecastResponseDto>(
        `/api/v1/forecasts?houseId=${houseId}`
      );
      console.log("✅ 예측 데이터 조회 성공:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ 예측 데이터 조회 실패:", error);
      throw error;
    }
  },
};
