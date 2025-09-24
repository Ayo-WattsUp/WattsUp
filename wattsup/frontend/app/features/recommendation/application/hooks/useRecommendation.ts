import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RecommendationService } from "../services/RecommendationService";
// import type { RecommendationResponse } from "../../domain/Recommendation";

const recommendationService = new RecommendationService();

/**
 * 추천 생성 훅 (버튼 클릭용)
 */
export const useCreateRecommendation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, deviceId }: { userId: number; deviceId: number }) =>
      recommendationService.createRecommendation(userId, deviceId),
    onSuccess: () => {
      // 추천 목록 새로고침
      queryClient.invalidateQueries({ queryKey: ["recommendations", "my"] });
    },
    onError: (error) => {
      console.error("추천 생성 실패:", error);
    },
  });
};

/**
 * 내 추천 목록 조회 훅
 */
export const useMyRecommendations = () => {
  return useQuery({
    queryKey: ["recommendations", "my"],
    queryFn: () => recommendationService.getMyRecommendations(),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
  });
};

/**
 * 추천 상세 조회 훅
 */
export const useRecommendationDetail = (id: number) => {
  return useQuery({
    queryKey: ["recommendations", id],
    queryFn: () => recommendationService.getRecommendationDetail(id),
    enabled: !!id, // id가 있을 때만 실행
    staleTime: 5 * 60 * 1000, // 5분
  });
};
