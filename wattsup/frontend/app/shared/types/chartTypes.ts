// 차트 데이터 타입 정의
export interface MonthlyUsageData {
  name: string;
  전력사용량: number;
  예상사용량: number;
}

export interface ApplianceUsageData {
  name: string;
  사용량: number;
  비용: number;
}

export interface PowerUsageRatioData {
  name: string;
  value: number;
  color: string;
}

export interface HourlyPowerData {
  hour: number;
  usage: number;
  isPeak?: boolean;
}

export interface PowerUsageSummary {
  currentUsage: number;
  previousUsage: number;
  unit: string;
  period: string;
}

export interface PeakHours {
  start: number;
  end: number;
  usage: number;
}

export interface OffPeakHours {
  start: number;
  end: number;
  usage: number;
}

export interface PeakOffPeakData {
  peakHours: PeakHours;
  offPeakHours: OffPeakHours;
  totalCost: number;
  averageDailyUsage: number;
}
