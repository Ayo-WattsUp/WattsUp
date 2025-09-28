// 예측 모델 정보 DTO
export interface ForecastModelDto {
  name: string;
  version: string;
  prediction_length: number;
  internal_chunk: number;
}

// 예측 데이터 DTO
export interface ForecastDataDto {
  device_id: string;
  userId: string;
  name: string;
  model: ForecastModelDto;
  horizon_days: number;
  start_date: string;
  end_date: string;
  days: { [date: string]: number };
}

// 예측 API 응답 DTO
export interface ForecastResponseDto {
  success: boolean;
  data: ForecastDataDto[];
  error: null;
}
