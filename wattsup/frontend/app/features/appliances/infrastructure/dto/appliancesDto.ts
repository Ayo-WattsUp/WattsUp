// ST 기기 정보 DTO
export interface ApplianceDto {
  id: string;
  stDeviceId: string;
  name: string;
  brand?: string;
  model?: string;
  type?: string;
  capabilities?: string[];
  createdAt: string;
}

// ST 기기 목록 조회 요청 DTO
export interface GetAppliancesRequestDto {
  page?: number;
  limit?: number;
  type?: string;
  keyword?: string;
  sort?: string;
}

// ST 기기 목록 조회 응답 DTO
export interface GetAppliancesResponseDto {
  items: ApplianceDto[];
  total: number;
}

// API 응답 래퍼
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}
