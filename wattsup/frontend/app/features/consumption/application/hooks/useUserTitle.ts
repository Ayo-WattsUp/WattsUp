import { useQuery } from "@tanstack/react-query";
import { consumptionApi } from "../../infrastructure/api/consumptionApi";
import type { UserTitleResponse } from "../../infrastructure/api/consumptionApi";
import { getUserTitle } from "../../../../shared/utils/userTitleUtils";
import {
  applianceUsageData,
  powerUsageSummary,
} from "../../../../shared/data/mockData";

/**
 * 사용자 칭호 조회 훅
 */
export function useUserTitle() {
  return useQuery({
    queryKey: ["userTitle"],
    queryFn: async (): Promise<UserTitleResponse> => {
      try {
        // 실제 API 호출 시도
        return await consumptionApi.getUserTitle();
      } catch {
        // API 실패 시 Mock 데이터 사용
        console.warn("User title API not available, using mock data");
        const mockTitle = getUserTitle(
          applianceUsageData,
          powerUsageSummary.currentUsage,
          powerUsageSummary.previousUsage,
          powerUsageSummary.period
        );

        return {
          ...mockTitle,
          achievedAt: new Date().toISOString(),
        };
      }
    },
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
  });
}

/**
 * 가전제품별 사용량 조회 훅
 */
export function useApplianceUsage(
  period: "daily" | "weekly" | "monthly" = "monthly"
) {
  return useQuery({
    queryKey: ["applianceUsage", period],
    queryFn: () => consumptionApi.getApplianceUsage(period),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
  });
}

/**
 * 전력 사용량 요약 조회 훅
 */
export function usePowerUsageSummary(
  period: "daily" | "weekly" | "monthly" = "monthly"
) {
  return useQuery({
    queryKey: ["powerUsageSummary", period],
    queryFn: () => consumptionApi.getPowerUsageSummary(period),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
  });
}
