import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  CompareChartResponse,
  CompareChartRequest,
} from "../../domain/CompareChart";

export const compareChartApi = {
  /**
   * 최근 N일 전력변화량 데이터 조회
   */
  getCompareChartData: async (
    request: CompareChartRequest
  ): Promise<CompareChartResponse> => {
    const response = await httpClient.get("/smart/daily/power-deltas", {
      params: {
        days: request.days,
        ...(request.houseId && { houseId: request.houseId }),
      },
    });
    return response.data;
  },
};
