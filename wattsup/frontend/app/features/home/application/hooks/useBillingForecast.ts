import { useQuery } from "@tanstack/react-query";
import { BillingService } from "../services/BillingService";

export function useBillingForecast(deviceId: number) {
  return useQuery({
    queryKey: ["billingForecast", deviceId],
    queryFn: () => BillingService.getBillingForecast(deviceId),
    staleTime: 15 * 60 * 1000, // 15분
    gcTime: 30 * 60 * 1000, // 30분
    enabled: !!deviceId, // deviceId가 있을 때만 실행
    refetchInterval: 15 * 60 * 1000, // 15분마다 자동 갱신
    refetchIntervalInBackground: true, // 백그라운드에서도 갱신
    retry: 3, // 실패 시 3번 재시도
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // 지수 백오프
  });
}
