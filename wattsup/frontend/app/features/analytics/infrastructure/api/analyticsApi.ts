import { httpClient } from "../../../../shared/infrastructure/api/httpClient";

export interface ApplianceUsageResponse {
  appliances: {
    name: string;
    usage: number;
    cost: number;
    frequency?: number; // 사용 빈도 (세탁기의 경우 빨래 횟수 등)
  }[];
  period: string;
  totalUsage: number;
}

export interface UserTitleResponse {
  title: string;
  description: string;
  icon: string;
  color: string;
  achievedAt: string;
}

export const analyticsApi = {
  // 가전제품별 사용량 조회
  getApplianceUsage: async (
    period: "daily" | "weekly" | "monthly" = "monthly"
  ): Promise<ApplianceUsageResponse> => {
    const response = await httpClient.get(
      `/analytics/appliances?period=${period}`
    );
    return response.data;
  },

  // 사용자 칭호 조회
  getUserTitle: async (): Promise<UserTitleResponse> => {
    const response = await httpClient.get("/analytics/user-title");
    return response.data;
  },

  // 전력 사용량 요약 조회
  getPowerUsageSummary: async (
    period: "daily" | "weekly" | "monthly" = "monthly"
  ) => {
    const response = await httpClient.get(
      `/analytics/power-usage-summary?period=${period}`
    );
    return response.data;
  },
};
