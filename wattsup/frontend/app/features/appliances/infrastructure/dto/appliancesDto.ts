/**
 * 기기(Appliance) 관련 DTO 타입 정의
 */

export interface ApplianceDto {
  deviceId: number;
  userId: number;
  productId: number | null;
  stDeviceId: string;
  deviceName: string;
  modelName: string | null;
  manufacturer: string;
  releaseYear: string | null;
  category: string;
  createdAt: string;
}

export interface GetAppliancesRequestDto {
  page?: number;
  limit?: number;
  type?: string;
  keyword?: string;
  sort?: string;
}

export interface GetAppliancesResponseDto {
  items: ApplianceDto[];
  total: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}
