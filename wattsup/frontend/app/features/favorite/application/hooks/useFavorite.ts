import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { favoriteApi } from "../../infrastructure/api/favoriteApi";
import { useState, useCallback, useEffect } from "react";

/**
 * 즐겨찾기 확인 훅 (recId 기반)
 */
export const useFavoriteCheck = (recId: number, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["favorite", "check", recId],
    queryFn: () => favoriteApi.checkFavorite(recId),
    enabled: enabled,
    staleTime: 1 * 60 * 1000, // 1분
    gcTime: 5 * 60 * 1000, // 5분
  });
};

/**
 * 즐겨찾기 목록 조회 훅
 */
export const useFavorites = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: ["favorites", params],
    queryFn: () => favoriteApi.getFavorites(params),
    staleTime: 0,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1, // 1번만 재시도
    refetchOnMount: true, // 컴포넌트 마운트시 항상 새로 가져오기
  });
};

/**
 * 즐겨찾기 추가 훅
 */
export const useAddFavorite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      recId,
      productImageUrl,
    }: {
      recId: number;
      productImageUrl?: string;
    }) => favoriteApi.addFavorite(recId, productImageUrl),
    onSuccess: (_, { recId }) => {
      // 즐겨찾기 목록 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      // 특정 제품의 즐겨찾기 확인 쿼리 무효화
      queryClient.invalidateQueries({
        queryKey: ["favorite", "check", recId],
      });
    },
    onError: (error) => {
      console.error("즐겨찾기 추가 실패:", error);
    },
  });
};

/**
 * 즐겨찾기 삭제 훅
 */
export const useRemoveFavorite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (favoriteId: number) =>
      favoriteApi.removeFavorite(favoriteId.toString()),
    onSuccess: () => {
      // 즐겨찾기 목록 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      // 모든 즐겨찾기 확인 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorite", "check"] });
    },
    onError: (error) => {
      console.error("즐겨찾기 삭제 실패:", error);
    },
  });
};

/**
 * recId로 즐겨찾기 삭제 훅 (추천 페이지용)
 */
export const useRemoveFavoriteByRecId = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recId: number) => favoriteApi.removeFavoriteByRecId(recId),
    onSuccess: () => {
      // 즐겨찾기 목록 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      // 모든 즐겨찾기 확인 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorite", "check"] });
    },
    onError: (error) => {
      console.error("recId로 즐겨찾기 삭제 실패:", error);
    },
  });
};

/**
 * 즐겨찾기 토글 훅 (통합 관리)
 */
export const useFavoriteToggle = (recId: number, productImageUrl?: string) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(true); // 초기값을 true로 설정 (recId 2는 이미 즐겨찾기됨)

  const { data: favoriteCheck } = useFavoriteCheck(recId);
  const addFavoriteMutation = useAddFavorite();
  const removeFavoriteByRecIdMutation = useRemoveFavoriteByRecId();

  // 즐겨찾기 상태 업데이트
  useEffect(() => {
    if (favoriteCheck?.data) {
      setIsFavorite(favoriteCheck.data.isFavorite);
    }
  }, [favoriteCheck]);

  const toggleFavorite = useCallback(async () => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      if (isFavorite) {
        // 즐겨찾기 삭제 - recId로 직접 삭제
        await removeFavoriteByRecIdMutation.mutateAsync(recId);
        setIsFavorite(false);
      } else {
        // 즐겨찾기 추가 (이미지 URL 포함)
        await addFavoriteMutation.mutateAsync({ recId, productImageUrl });
        setIsFavorite(true);
      }
    } catch (error) {
      console.error("즐겨찾기 토글 실패:", error);
    } finally {
      setIsLoading(false);
    }
  }, [
    isFavorite,
    isLoading,
    recId,
    productImageUrl,
    addFavoriteMutation,
    removeFavoriteByRecIdMutation,
  ]);

  return {
    isFavorite,
    isLoading:
      isLoading ||
      addFavoriteMutation.isPending ||
      removeFavoriteByRecIdMutation.isPending,
    toggleFavorite,
    error: addFavoriteMutation.error || removeFavoriteByRecIdMutation.error,
  };
};
