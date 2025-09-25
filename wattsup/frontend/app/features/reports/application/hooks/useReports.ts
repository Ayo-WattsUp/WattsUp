import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "../../infrastructure/api/reportsApi";

/**
 * 소비 패턴 리포트 조회 훅
 */
export const useConsumptionReport = (days: number) => {
  return useQuery({
    queryKey: ["reports", "consumption", days],
    queryFn: () => reportsApi.getConsumptionReport(days),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
    enabled: days > 0, // days가 양수일 때만 실행
    retry: false, // API 실패 시 재시도 안함 (목업 데이터 사용)
  });
};