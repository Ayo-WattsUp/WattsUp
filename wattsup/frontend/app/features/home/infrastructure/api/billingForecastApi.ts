import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  BillingForecastResponse,
  BillingForecastRequest,
} from "../../domain/BillingForecast";

export const billingForecastApi = {
  /**
   * 예상 요금 조회
   */
  getBillingForecast: async (
    deviceId: number
  ): Promise<BillingForecastResponse> => {
    const response = await httpClient.get(
      `/api/v1/billing/forecast/${deviceId}`
    );
    return response.data;
  },

  /**
   * 여러 기기의 예상 요금 일괄 조회
   */
  getMultipleBillingForecasts: async (
    deviceIds: number[]
  ): Promise<BillingForecastResponse[]> => {
    const response = await httpClient.post("/api/v1/billing/forecast/batch", {
      deviceIds,
    });
    return response.data;
  },

  /**
   * 예상 요금 계산 (클라이언트 사이드 계산)
   */
  calculateBillingForecast: async (
    request: BillingForecastRequest
  ): Promise<BillingForecastResponse> => {
    const response = await httpClient.post(
      "/api/v1/billing/forecast/calculate",
      request
    );
    return response.data;
  },
};
