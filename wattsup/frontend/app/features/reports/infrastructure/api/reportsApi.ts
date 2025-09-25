import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type { ReportsResponseDto } from "../dto/reportsDto";

/**
 * 소비 패턴 리포트 API
 */
export const reportsApi = {
  /**
   * 소비 패턴 데이터 조회
   * POST /api/v1/reports?days={days}
   */
  async getConsumptionReport(days: number): Promise<ReportsResponseDto> {
    console.log("📊 소비 패턴 데이터 조회 (실제 API):", days);

    try {
      const response = await httpClient.post<ReportsResponseDto>(
        `/api/v1/reports?days=${days}`,
        {}, // 빈 body
        {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`
          }
        }
      );
      console.log("✅ 소비 패턴 데이터 조회 성공:", response.data);
      return response.data;
    } catch (error: any) {
      console.error("❌ 소비 패턴 데이터 조회 실패:", error);
      console.error("📝 요청 URL:", `/api/v1/reports?days=${days}`);
      if (error.response) {
        console.error("📋 서버 응답:", error.response.data);
        console.error("📋 상태 코드:", error.response.status);
      }
      throw error;
    }
  },
};