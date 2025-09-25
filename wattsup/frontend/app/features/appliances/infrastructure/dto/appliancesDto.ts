/**
 * 기기(Appliance) 관련 DTO 타입 정의
 */

export interface ApplianceDto {
  id: string;
  name: string;
  type: string;
  status: "on" | "off" | "unknown";
  room?: string;
  manufacturer?: string;
  model?: string;
  capabilities?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GetAppliancesRequestDto {
  page?: number;
  limit?: number;
  type?: string;
  keyword?: string;
  sort?: string;
  room?: string;
}

export interface GetAppliancesResponseDto {
  items: ApplianceDto[];
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}