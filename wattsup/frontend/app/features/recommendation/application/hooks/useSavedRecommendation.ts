import { useQuery } from "@tanstack/react-query";
import { savedRecommendationApi } from "../../infrastructure/api/savedRecommendationApi";

/**
 * 저장된 추천 상세 조회 훅
 */
export const useSavedRecommendation = (recId: number) => {
  return useQuery({
    queryKey: ["saved-recommendation", recId],
    queryFn: () => savedRecommendationApi.getSavedRecommendation(recId),
    enabled: !!recId && recId > 0, // recId가 유효할 때만 요청
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
    retry: 1, // 1번만 재시도
  });
};