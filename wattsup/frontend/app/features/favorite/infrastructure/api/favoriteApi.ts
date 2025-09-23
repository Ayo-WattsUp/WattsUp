import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  FavoriteCheckResponseDto,
  FavoriteListResponseDto,
  FavoriteCreateRequestDto,
  FavoriteCreateResponseDto,
  FavoriteDeleteResponseDto,
} from "../dto/FavoriteDto";

// 목업 데이터 - 추천 페이지에서만 추가되도록 초기화
const mockFavorites: { productId: number; isFavorite: boolean }[] = [
  { productId: 323, isFavorite: false }, // 추천 페이지에서 나오는 TV (처음엔 즐겨찾기 안됨)
];

/**
 * 즐겨찾기 관련 API 호출 함수들
 */
export const favoriteApi = {
  /**
   * 즐겨찾기 확인 API
   * GET /api/v1/favorites/check/{productId}
   */
  async checkFavorite(productId: number): Promise<FavoriteCheckResponseDto> {
    console.log("🔍 즐겨찾기 확인 (실제 API):", productId);

    try {
      const response = await favoriteHttpClient.get<FavoriteCheckResponseDto>(
        `/api/v1/favorites/check/${productId}`,
        {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`
          }
        }
      );
      console.log("✅ 즐겨찾기 확인 성공:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ 즐겨찾기 확인 실패:", error);
      // API 실패 시 즐겨찾기 안됨으로 반환
      return {
        success: true,
        data: {
          isFavorite: false
        }
      };
    }
  },

  /**
   * 즐겨찾기 목록 조회 API
   * GET /api/v1/favorites
   */
  async getFavorites(params?: {
    type?: 'device' | 'product';
    page?: number;
    limit?: number;
    sort?: string;
  }): Promise<FavoriteListResponseDto> {
    console.log("📋 즐겨찾기 목록 조회 (실제 API):", params);

    try {
      const response = await favoriteHttpClient.get<FavoriteListResponseDto>(
        "/api/v1/favorites",
        {
          params,
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`
          }
        }
      );
      console.log("✅ 즐겨찾기 목록 조회 성공:", response.data);
      console.log("📋 즐겨찾기 항목들 (favoriteId 확인용):", JSON.stringify(response.data.data.items, null, 2));
      return response.data;
    } catch (error) {
      console.error("❌ 즐겨찾기 목록 조회 실패:", error);
      // API 실패 시 빈 목록 반환
      return {
        success: true,
        data: {
          items: [],
          pagination: {
            last: true,
            page: 0,
            totalElements: 0,
            first: true,
            size: 20,
            totalPages: 0
          }
        },
        error: null
      };
    }
  },

  /**
   * 즐겨찾기 추가 API
   * POST /api/v1/favorites
   */
  async addFavorite(productId: number): Promise<FavoriteCreateResponseDto> {
    console.log("➕ 즐겨찾기 추가 (실제 API):", productId);

    const requestBody = {
      type: "product",
      productId: productId
    };

    try {
      const response = await favoriteHttpClient.post<FavoriteCreateResponseDto>(
        "/api/v1/favorites",
        requestBody,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`
          }
        }
      );
      console.log("✅ 즐겨찾기 추가 성공:", response.data);
      return response.data;
    } catch (error: any) {
      console.error("❌ 즐겨찾기 추가 실패:", error);
      console.error("📝 요청 바디:", requestBody);
      if (error.response) {
        console.error("📋 서버 응답:", error.response.data);
        console.error("📋 상태 코드:", error.response.status);
      }
      throw error;
    }
  },

  /**
   * 즐겨찾기 삭제 API
   * DELETE /api/v1/favorites/{favoriteId}
   */
  async removeFavorite(favoriteId: number): Promise<FavoriteDeleteResponseDto> {
    console.log("➖ 즐겨찾기 삭제 (실제 API):", favoriteId);

    try {
      const response = await favoriteHttpClient.delete<FavoriteDeleteResponseDto>(
        `/api/v1/favorites/${favoriteId}`,
        {
          headers: {
            Authorization: `Bearer eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOjEsImVtYWlsIjoidXNlcjFAZXhhbXBsZS5jb20iLCJpYXQiOjE3NTgyOTMwMTksImV4cCI6MTc1ODg5NzgxOX0.bR7G6ReFZA9KXFLontR0LE_QHBYkKtl_Vis4kga-lac`
          }
        }
      );
      console.log("✅ 즐겨찾기 삭제 성공:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ 즐겨찾기 삭제 실패:", error);
      throw error;
    }
  },

  /**
   * 특정 제품의 즐겨찾기 여부 확인 (내부 유틸리티 함수)
   */
  async findFavoriteByProductId(productId: number): Promise<{ isFavorite: boolean; favoriteId?: number }> {
    console.log("🔎 즐겨찾기 ID 찾기 (실제 API):", productId);

    try {
      const favorites = await this.getFavorites();
      const favorite = favorites.data.items.find(item => item.productId === productId);
      return {
        isFavorite: !!favorite,
        favoriteId: favorite ? favorite.productId : undefined  // 임시로 productId 사용
      };
    } catch (error) {
      console.error("즐겨찾기 확인 실패:", error);
      return { isFavorite: false };
    }
  }
};