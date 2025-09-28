import { useState, useEffect } from "react";
import { appliancesService } from "../services/AppliancesService";
import type {
  GetAppliancesRequestDto,
  GetAppliancesResponseDto,
  ApplianceDto,
} from "../../infrastructure/dto/appliancesDto";

/**
 * ST 기기 목록을 관리하는 훅
 */
export const useAppliances = (initialParams: GetAppliancesRequestDto = {}) => {
  const [appliances, setAppliances] = useState<ApplianceDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<GetAppliancesRequestDto>(initialParams);

  /**
   * 기기 목록을 조회합니다.
   */
  const fetchAppliances = async (newParams?: GetAppliancesRequestDto) => {
    setLoading(true);
    setError(null);

    // 최대 1초까지만 로딩 표시
    const loadingTimeout = setTimeout(() => {
      setLoading(false);
    }, 1000);

    try {
      const currentParams = newParams || params;
      const response = await appliancesService.getAppliances(currentParams);

      setAppliances(response.items || []);
      setTotal(response.total || 0);
      setParams(currentParams);

      // API 응답이 오면 타임아웃 취소하고 즉시 로딩 종료
      clearTimeout(loadingTimeout);
      setLoading(false);
    } catch (err) {
      console.error("기기 목록 조회 에러:", err);
      setError(
        err instanceof Error ? err.message : "기기 목록 조회에 실패했습니다."
      );
      setAppliances([]);
      setTotal(0);

      // 에러가 발생해도 타임아웃 취소하고 즉시 로딩 종료
      clearTimeout(loadingTimeout);
      setLoading(false);
    }
  };

  /**
   * 파라미터를 업데이트하고 기기 목록을 다시 조회합니다.
   */
  const updateParams = (newParams: Partial<GetAppliancesRequestDto>) => {
    const updatedParams = { ...params, ...newParams };
    fetchAppliances(updatedParams);
  };

  /**
   * 페이지를 변경합니다.
   */
  const changePage = (page: number) => {
    updateParams({ page });
  };

  /**
   * 페이지 크기를 변경합니다.
   */
  const changeLimit = (limit: number) => {
    updateParams({ limit, page: 1 }); // 페이지 크기 변경 시 첫 페이지로
  };

  /**
   * 기기 타입으로 필터링합니다.
   */
  const filterByType = (type: string) => {
    updateParams({ type, page: 1 });
  };

  /**
   * 키워드로 검색합니다.
   */
  const searchByKeyword = (keyword: string) => {
    updateParams({ keyword, page: 1 });
  };

  /**
   * 정렬 옵션을 변경합니다.
   */
  const sortBy = (sort: string) => {
    updateParams({ sort });
  };

  /**
   * 필터를 초기화합니다.
   */
  const resetFilters = () => {
    updateParams({
      type: undefined,
      keyword: undefined,
      sort: undefined,
      page: 1,
    });
  };

  // 초기 로드
  useEffect(() => {
    fetchAppliances();
  }, []);

  return {
    appliances,
    total,
    loading,
    error,
    params,
    fetchAppliances,
    updateParams,
    changePage,
    changeLimit,
    filterByType,
    searchByKeyword,
    sortBy,
    resetFilters,
  };
};
