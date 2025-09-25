import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
// 이 부분을 수정
import type { ReportsResponseDto } from "../../../../features/reports/infrastructure/dto/reportsDto";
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
        {} // 빈 body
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
