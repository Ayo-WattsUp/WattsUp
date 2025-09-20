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

// API 응답 타입 정의
export interface DailyEnergyData {
  date: string;
  energyWh: number;
  source: "mixed" | "estimated" | "actual";
}

export interface DeviceData {
  deviceId: number;
  deviceName: string;
  modelName: string;
  manufacturer: string;
  daily: DailyEnergyData[];
  totalWh: number;
}

export interface DateRange {
  from: string;
  to: string;
  daysRequested: number;
  daysAvailable: number;
}

export interface EnergyDataSummary {
  totalWh: number;
  deviceCount: number;
  daysRequested: number;
  daysAvailable: number;
}

export interface MonthlyReportResponse {
  userId: number;
  range: DateRange;
  timezone: string;
  devices: DeviceData[];
  summary: EnergyDataSummary;
}
