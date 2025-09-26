export interface OperationsAppliance {
  name: string;
  deviceId: string;
  power_consumption: number;
  energy_efficiency: number;
  active_inactive: number[]; // 24시간 배열, 1=켜짐, 0=꺼짐
}

export interface OperationsHouse {
  houseId: string;
  houseType: number;
  appliances: OperationsAppliance[];
}

export interface OperationsData {
  timestamp: string;
  temperature: number;
  windchill: number;
  humidity: number;
  houses: OperationsHouse[];
}

export interface OperationsResponse {
  success: boolean;
  count: number;
  data: OperationsData[];
  error?: {
    code: string;
    message: string;
    detail: string;
  };
}

export interface OperationsRequest {
  days: number;
}

// 기기별 주간 사용량 분석 결과
export interface DeviceWeeklyUsage {
  deviceName: string;
  deviceId: string;
  weeklyAverageHours: number; // 주간 평균 사용 시간
}

// 전체 가정의 주간 사용량 분석 결과
export interface HouseWeeklyUsage {
  weeklyAverageHours: number; // 모든 기기 통합 주간 평균 사용 시간
}