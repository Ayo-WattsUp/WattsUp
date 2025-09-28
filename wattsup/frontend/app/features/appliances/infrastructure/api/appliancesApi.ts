import axios from "axios";
import type {
  GetAppliancesRequestDto,
  GetAppliancesResponseDto,
  ApiResponse,
  ApplianceDto,
} from "../dto/appliancesDto";

// ST 서버용 HTTP 클라이언트 (Home.tsx와 동일한 방식)
const stHttpClient = axios.create({
  baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

/**
 * ST 기기 관련 API 호출 함수들
 */
export const appliancesApi = {
  /**
   * ST 내 기기 목록 조회 API
   * GET /api/v1/devices
   */
  async getAppliances(
    params: GetAppliancesRequestDto = {}
  ): Promise<ApiResponse<GetAppliancesResponseDto>> {
    try {
      // 실제 API 호출
      const response = await stHttpClient.get<{
        success: boolean;
        data: ApplianceDto[];
        error: null;
      }>("/api/v1/devices", {
        params,
      });

      console.log("API 응답:", response.data);

      // API 응답을 우리가 기대하는 형태로 변환
      const appliancesData: GetAppliancesResponseDto = {
        items: response.data.data || [],
        total: response.data.data?.length || 0,
      };

      return {
        success: true,
        data: appliancesData,
      };
    } catch (error) {
      // API 실패 시 빈 배열 반환
      console.error("ST 기기 목록 API 호출 실패:", error);

      return {
        success: false,
        data: {
          items: [],
          total: 0,
        },
      };
    }
  },

  /**
   * 기기 연도 수정 API
   * PATCH /api/v1/devices/{deviceId}
   */
  async updateDeviceYear(
    deviceId: number,
    releaseYear: string
  ): Promise<ApiResponse<ApplianceDto>> {
    try {
      const response = await stHttpClient.patch<{
        success: boolean;
        data: ApplianceDto;
        error: null;
      }>(`/api/v1/devices/${deviceId}`, {
        releaseYear,
      });

      console.log("기기 연도 수정 API 응답:", response.data);

      return {
        success: true,
        data: response.data.data,
      };
    } catch (error) {
      console.error("기기 연도 수정 API 호출 실패:", error);
      return {
        success: false,
        data: null as unknown as ApplianceDto,
      };
    }
  },
};
