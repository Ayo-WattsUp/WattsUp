// 즐겨찾기 항목 DTO
export interface FavoriteItemDto {
  favoriteId: number;
  recId: number;
  productId?: number;
  productName?: string;
  productImageUrl?: string;
  rationale?: string;
  score?: number;
  createdAt: string;
}

// 페이지네이션 정보 DTO
export interface PaginationDto {
  last: boolean;
  page: number;
  totalElements: number;
  first: boolean;
  size: number;
  totalPages: number;
}

// 즐겨찾기 목록 응답 DTO
export interface FavoriteListResponseDto {
  success: boolean;
  data: {
    items: FavoriteItemDto[];
    pagination: PaginationDto;
  };
  error: null;
}

// 즐겨찾기 확인 응답 DTO
export interface FavoriteCheckResponseDto {
  success: boolean;
  data: {
    isFavorite: boolean;
    favoriteId?: number;
  };
}

// 즐겨찾기 추가 요청 DTO
export interface FavoriteCreateRequestDto {
  recId: number;
}

// 즐겨찾기 추가 응답 DTO
export interface FavoriteCreateResponseDto {
  success: boolean;
  data: {
    favoriteId: number;
    recId: number;
    productId?: number;
    rationale?: string;
    score?: number;
    createdAt: string;
  };
  error: null;
}

// 즐겨찾기 삭제 응답 DTO
export interface FavoriteDeleteResponseDto {
  success: boolean;
  data: {
    deleted: boolean;
    favoriteId: string;
    deletedAt: string;
  };
}
