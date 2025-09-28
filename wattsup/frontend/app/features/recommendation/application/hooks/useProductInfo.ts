import { useQuery } from "@tanstack/react-query";
import { productApi } from "../../infrastructure/api/productApi";

/**
 * 제품 정보를 가져오는 커스텀 훅
 */
export const useProductInfo = (productId: number) => {
  return useQuery({
    queryKey: ["product", productId],
    queryFn: () => productApi.getProductInfo(productId),
    enabled: !!productId, // productId가 있을 때만 쿼리 실행
    staleTime: 5 * 60 * 1000, // 5분간 캐시 유지
    retry: 2, // 실패 시 2번 재시도
  });
};
