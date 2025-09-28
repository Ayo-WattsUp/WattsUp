import { useQuery } from "@tanstack/react-query";
import { CompareChartService } from "../services/CompareChartService";
import type { ChartData } from "../../domain/CompareChart";

export function useCompareChart(houseId?: string) {
  return useQuery<ChartData>({
    queryKey: ["compareChart", houseId],
    queryFn: () => CompareChartService.getCompareChartData(houseId),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
    refetchInterval: 5 * 60 * 1000, // 5분마다 자동 갱신
    refetchIntervalInBackground: true,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });
}
