import { appliancesApi } from "../../infrastructure/api/appliancesApi";
import type {
  GetAppliancesRequestDto,
  GetAppliancesResponseDto,
  ApplianceDto,
} from "../../infrastructure/dto/AppliancesDto";

/**
 * 기기 관련 비즈니스 로직을 처리하는 서비스
 */
export class AppliancesService {
  /**
   * ST 기기 목록을 조회합니다.
   * @param params 조회 파라미터
   * @returns 기기 목록과 총 개수
   */
  async getAppliances(
    params: GetAppliancesRequestDto = {}
  ): Promise<GetAppliancesResponseDto> {
    const response = await appliancesApi.getAppliances(params);

    if (!response.success) {
      throw new Error("기기 목록 조회에 실패했습니다.");
    }

    return response.data;
  }

  /**
   * 기기 타입별로 필터링된 목록을 조회합니다.
   * @param type 기기 타입
   * @param params 추가 조회 파라미터
   * @returns 필터링된 기기 목록
   */
  async getAppliancesByType(
    type: string,
    params: Omit<GetAppliancesRequestDto, "type"> = {}
  ): Promise<GetAppliancesResponseDto> {
    return this.getAppliances({ ...params, type });
  }

  /**
   * 키워드로 기기를 검색합니다.
   * @param keyword 검색 키워드
   * @param params 추가 조회 파라미터
   * @returns 검색된 기기 목록
   */
  async searchAppliances(
    keyword: string,
    params: Omit<GetAppliancesRequestDto, "keyword"> = {}
  ): Promise<GetAppliancesResponseDto> {
    return this.getAppliances({ ...params, keyword });
  }

  /**
   * 기기 목록을 정렬하여 조회합니다.
   * @param sort 정렬 옵션 (예: "name,asc", "createdAt,desc")
   * @param params 추가 조회 파라미터
   * @returns 정렬된 기기 목록
   */
  async getSortedAppliances(
    sort: string,
    params: Omit<GetAppliancesRequestDto, "sort"> = {}
  ): Promise<GetAppliancesResponseDto> {
    return this.getAppliances({ ...params, sort });
  }
}

// 싱글톤 인스턴스
export const appliancesService = new AppliancesService();
