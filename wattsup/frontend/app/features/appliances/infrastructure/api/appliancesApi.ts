import axios from "axios";
import type {
  GetAppliancesRequestDto,
  GetAppliancesResponseDto,
  ApiResponse,
} from "../dto/appliancesDto";

// ST 서버용 HTTP 클라이언트
const stHttpClient = axios.create({
  baseURL: "https://j13a201a.p.ssafy.io",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// 목업 데이터
const mockAppliances = [
  {
    id: "dev-1",
    name: "Bespoke 냉장고",
    type: "refrigerator",
    status: "on" as const,
    manufacturer: "Samsung",
    model: "RF90A...",
    capabilities: ["powerMeter", "switch"],
    createdAt: "2025-09-01T10:00:00+09:00",
    updatedAt: "2025-09-01T10:00:00+09:00",
  },
  {
    id: "dev-2",
    name: "무풍에어컨",
    type: "air_conditioner",
    status: "off" as const,
    manufacturer: "Samsung",
    model: "AF17TX977G2B",
    capabilities: ["powerMeter", "switch", "temperatureMeasurement"],
    createdAt: "2025-09-02T14:30:00+09:00",
    updatedAt: "2025-09-02T14:30:00+09:00",
  },
  {
    id: "dev-3",
    name: "트롬 세탁기",
    type: "washing_machine",
    status: "on" as const,
    manufacturer: "LG",
    model: "WD95J9400KS",
    capabilities: ["powerMeter", "switch"],
    createdAt: "2025-09-03T09:15:00+09:00",
    updatedAt: "2025-09-03T09:15:00+09:00",
  },
  {
    id: "dev-4",
    name: "QLED TV",
    type: "tv",
    status: "off" as const,
    manufacturer: "Samsung",
    model: "QN85QN90A",
    capabilities: ["powerMeter", "switch"],
    createdAt: "2025-09-04T16:45:00+09:00",
    updatedAt: "2025-09-04T16:45:00+09:00",
  },
];

/**
 * ST 기기 관련 API 호출 함수들
 */
export const appliancesApi = {
  /**
   * ST 내 기기 목록 조회 API
   * GET /smart/devices
   */
  async getAppliances(
    params: GetAppliancesRequestDto = {}
  ): Promise<ApiResponse<GetAppliancesResponseDto>> {
    try {
      // 실제 API 호출
      const response = await stHttpClient.get<
        ApiResponse<GetAppliancesResponseDto>
      >("/smart/devices", {
        params,
        headers: {
          Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`,
        },
      });
      return response.data;
    } catch (error) {
      // API 실패 시 목업 데이터 반환
      console.log("ST 기기 목록 API 호출 실패, 목업 데이터 사용:", error);

      // 필터링 로직 적용
      let filteredAppliances = [...mockAppliances];

      if (params.type) {
        filteredAppliances = filteredAppliances.filter(
          (appliance) => appliance.type === params.type
        );
      }

      if (params.keyword) {
        const keyword = params.keyword.toLowerCase();
        filteredAppliances = filteredAppliances.filter(
          (appliance) =>
            appliance.name.toLowerCase().includes(keyword) ||
            appliance.model?.toLowerCase().includes(keyword) ||
            appliance.manufacturer?.toLowerCase().includes(keyword)
        );
      }

      // 정렬 로직 적용
      if (params.sort) {
        const [field, order] = params.sort.split(",");
        filteredAppliances.sort((a, b) => {
          const aValue = a[field as keyof typeof a];
          const bValue = b[field as keyof typeof b];

          if (typeof aValue === "string" && typeof bValue === "string") {
            return order === "desc"
              ? bValue.localeCompare(aValue)
              : aValue.localeCompare(bValue);
          }

          return 0;
        });
      }

      // 페이지네이션 적용
      const page = params.page || 1;
      const limit = params.limit || 20;
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedAppliances = filteredAppliances.slice(
        startIndex,
        endIndex
      );

      return {
        success: true,
        data: {
          items: paginatedAppliances,
          total: filteredAppliances.length,
        },
      };
    }
  },
};
