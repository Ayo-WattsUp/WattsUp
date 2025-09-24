// 예상 요금 관련 도메인 타입 정의

export interface BillingForecastResponse {
  success: boolean;
  data: {
    deviceId: number;
    deviceName: string;
    monthlyExpectedBill: number;
    previousMonthBill: number;
    currency: string;
    savings: {
      isSaving: boolean;
      amount: number;
      message: string;
    };
    comparisonImage: string;
    forecastDate: string;
    usage: {
      totalKwh: number;
      dailyAverage: number;
    };
  };
  error?: any;
}

export interface BillingForecastRequest {
  deviceId: number;
  period?: "monthly" | "weekly" | "daily";
}
