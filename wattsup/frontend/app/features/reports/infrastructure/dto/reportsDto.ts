// 일별 사용량 데이터
export interface DailyUsageDto {
  date: string; // yyyy-MM-dd
  energyWh: number;
  source: string; // "measured" | "none" | ...
}

// 기기별 데이터
export interface DeviceReportDto {
  deviceId: number;
  deviceName: string | null;
  modelName: string | null;
  manufacturer: string | null;
  daily: DailyUsageDto[];
  totalWh: number;
}

// 기간 정보
export interface DateRangeDto {
  from: string; // yyyy-MM-dd
  to: string; // yyyy-MM-dd
  daysRequested: number;
  daysAvailable: number;
}

// 요약 정보
export interface SummaryDto {
  totalWh: number;
  deviceCount: number;
  daysRequested: number;
  daysAvailable: number;
}

// 전체 응답 데이터
export interface ReportsResponseDto {
  success: boolean;
  data: {
    userId: number;
    range: DateRangeDto;
    timezone: string;
    devices: DeviceReportDto[];
    summary: SummaryDto;
  };
  error: null | any;
}