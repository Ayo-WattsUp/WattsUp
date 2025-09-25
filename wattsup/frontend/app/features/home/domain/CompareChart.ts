export interface PowerDeltaData {
  timestamp: string; // "2025-09-21T00:00:00.000Z"
  houses: Array<{
    houseId: string;
    appliances: Array<{
      name: string;
      deviceId: string;
      power_delta: number[]; // 24시간 시간대별 전력 변화량
    }>;
  }>;
}

export interface CompareChartResponse {
  success: boolean;
  count: number;
  data: PowerDeltaData[];
}

export interface CompareChartRequest {
  days: number;
  houseId?: string;
}

export interface ChartData {
  currentMonth: number[]; // 이번달 일별 사용량
  previousMonth: number[]; // 지난달 일별 사용량
  currentMonthTotal: number; // 이번달 총 사용량 (Wh)
  previousMonthTotal: number; // 지난달 총 사용량 (Wh)
  currentMonthBill: number; // 이번달 예상 요금 (원)
  previousMonthBill: number; // 지난달 요금 (원)
}
