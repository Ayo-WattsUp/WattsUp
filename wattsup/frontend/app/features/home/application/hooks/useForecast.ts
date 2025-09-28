import { useQuery } from "@tanstack/react-query";
import { forecastApi } from "../../infrastructure/api/forecastApi";

/**
 * 예측 데이터 조회 훅
 */
export const useForecast = (houseId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["forecast", houseId],
    queryFn: () => forecastApi.getForecasts(houseId),
    enabled: enabled && !!houseId,
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
    retry: 1,
  });
};
