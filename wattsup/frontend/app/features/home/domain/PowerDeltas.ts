export interface PowerDeltaAppliance {
  name: string;
  deviceId: string;
  power_delta: number[]; // 24시간 시간대별 전력 변화량
}

export interface PowerDeltaHouse {
  houseId: string;
  appliances: PowerDeltaAppliance[];
}

export interface PowerDeltaData {
  timestamp: string;
  houses: PowerDeltaHouse[];
}

export interface PowerDeltasResponse {
  success: boolean;
  count: number;
  data: PowerDeltaData[];
  error?: {
    code: string;
    message: string;
    detail: string;
  };
}

export interface PowerDeltasRequest {
  days: number;
}

export interface WeeklyAnalysis {
  weeklyAverageUsage: number; // 주간 평균 사용량
  peakDay: {
    date: string;
    usage: number;
  }; // 피크 데이 (가장 많이 전력 소비한 날)
  primaryUsageHour: number; // 주요 이용 시간 (0-23)
  mostUsedDevice: {
    name: string;
    deviceId: string;
    totalUsage: number;
  }; // 최다 이용 기기
}