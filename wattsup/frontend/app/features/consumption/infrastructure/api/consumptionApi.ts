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

// 전력 사용량 조회 API 응답 타입
export interface PowerUsageReportResponse {
  success: boolean;
  data: {
    userId: number;
    range: {
      from: string;
      to: string;
      daysRequested: number;
      daysAvailable: number;
    };
    timezone: string;
    devices: {
      deviceId: number;
      deviceName: string | null;
      modelName: string | null;
      manufacturer: string | null;
      daily: {
        date: string;
        energyWh: number;
        source: string;
      }[];
      totalWh: number;
    }[];
    summary: {
      totalWh: number;
      deviceCount: number;
      daysRequested: number;
      daysAvailable: number;
    };
  };
  error: string | null;
}

export const consumptionApi = {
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

  // 전력 사용량 조회 (새로 추가)
  getPowerUsageReport: async (
    days: number
  ): Promise<PowerUsageReportResponse> => {
    const response = await httpClient.post(`/api/v1/reports`, null, {
      params: { days },
    });
    return response.data;
  },
};
