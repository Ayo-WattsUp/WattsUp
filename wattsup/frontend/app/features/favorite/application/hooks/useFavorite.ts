import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { favoriteApi } from "../../infrastructure/api/favoriteApi";
import { useState, useCallback, useEffect } from "react";

/**
 * 즐겨찾기 확인 훅
 */
export const useFavoriteCheck = (productId: number) => {
  return useQuery({
    queryKey: ["favorite", "check", productId],
    queryFn: () => favoriteApi.checkFavorite(productId),
    staleTime: 1 * 60 * 1000, // 1분
    gcTime: 5 * 60 * 1000, // 5분
  });
};

/**
 * 즐겨찾기 목록 조회 훅
 */
export const useFavorites = (params?: {
  type?: "device" | "product";
  page?: number;
  limit?: number;
  sort?: string;
}) => {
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
    mutationFn: (productId: number) => favoriteApi.addFavorite(productId),
    onSuccess: (_, productId) => {
      // 즐겨찾기 목록 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["favorites"] });
      // 특정 제품의 즐겨찾기 확인 쿼리 무효화
      queryClient.invalidateQueries({
        queryKey: ["favorite", "check", productId],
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
    mutationFn: (favoriteId: number) => favoriteApi.removeFavorite(favoriteId),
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
 * 즐겨찾기 토글 훅 (통합 관리)
 */
export const useFavoriteToggle = (productId: number) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const { data: favoriteCheck } = useFavoriteCheck(productId);
  const addFavoriteMutation = useAddFavorite();
  const removeFavoriteMutation = useRemoveFavorite();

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
        // 즐겨찾기 삭제 - 목록에서 favoriteId 찾기
        const favoriteInfo =
          await favoriteApi.findFavoriteByProductId(productId);
        if (favoriteInfo.favoriteId) {
          await removeFavoriteMutation.mutateAsync(favoriteInfo.favoriteId);
          setIsFavorite(false);
        }
      } else {
        // 즐겨찾기 추가
        await addFavoriteMutation.mutateAsync(productId);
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
    productId,
    addFavoriteMutation,
    removeFavoriteMutation,
  ]);

  return {
    isFavorite,
    isLoading:
      isLoading ||
      addFavoriteMutation.isPending ||
      removeFavoriteMutation.isPending,
    toggleFavorite,
    error: addFavoriteMutation.error || removeFavoriteMutation.error,
  };
};
