import { httpClient } from "../../../../shared/infrastructure/api/httpClient";
import type {
  FavoriteCheckResponseDto,
  FavoriteListResponseDto,
  FavoriteCreateResponseDto,
  FavoriteDeleteResponseDto,
} from "../dto/FavoriteDto";

/**
 * 즐겨찾기 관련 API 호출 함수들
 */
export const favoriteApi = {
  /**
   * 즐겨찾기 확인 API (recId 기반)
   * GET /api/v1/favorites/check/{recId}
   */
  async checkFavorite(recId: number): Promise<FavoriteCheckResponseDto> {
    console.log("🔍 즐겨찾기 확인 (recId 기반):", recId);

    try {
      const response = await httpClient.get<FavoriteCheckResponseDto>(
        `/api/v1/favorites/check/${recId}`
      );
      console.log("✅ 즐겨찾기 확인 성공:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ 즐겨찾기 확인 실패:", error);
      // API 실패 시 즐겨찾기 안됨으로 반환
      return {
        success: true,
        data: {
          isFavorite: false,
        },
      };
    }
  },

  /**
   * 즐겨찾기 목록 조회 API
   * GET /api/v1/favorites
   */
  async getFavorites(params?: {
    page?: number;
    limit?: number;
  }): Promise<FavoriteListResponseDto> {
    console.log("📋 즐겨찾기 목록 조회 (실제 API):", params);

    try {
      const response = await httpClient.get<FavoriteListResponseDto>(
        "/api/v1/favorites",
        {
          params,
        }
      );
      console.log("✅ 즐겨찾기 목록 조회 성공:", response.data);
      console.log(
        "📋 즐겨찾기 항목들 (favoriteId 확인용):",
        JSON.stringify(response.data.data.items, null, 2)
      );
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
            totalPages: 0,
          },
        },
        error: null,
      };
    }
  },

  /**
   * 즐겨찾기 추가 API (이미지 정보 포함)
   * POST /api/v1/favorites
   */
  async addFavorite(
    recId: number,
    productImageUrl?: string
  ): Promise<FavoriteCreateResponseDto> {
    console.log("➕ 즐겨찾기 추가 (실제 API):", recId, productImageUrl);

    const requestBody = {
      recId: recId,
      productImageUrl: productImageUrl, // 이미지 URL 추가
    };

    try {
      const response = await httpClient.post<FavoriteCreateResponseDto>(
        "/api/v1/favorites",
        requestBody,
        {
          headers: {
            "Content-Type": "application/json",
          },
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
  async removeFavorite(favoriteId: string): Promise<FavoriteDeleteResponseDto> {
    console.log("➖ 즐겨찾기 삭제 (실제 API):", favoriteId);

    try {
      const response = await httpClient.delete<FavoriteDeleteResponseDto>(
        `/api/v1/favorites/${favoriteId}`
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
  async findFavoriteByProductId(
    productId: number
  ): Promise<{ isFavorite: boolean; favoriteId?: number }> {
    console.log("🔎 즐겨찾기 ID 찾기 (실제 API):", productId);

    try {
      const favorites = await this.getFavorites();
      const favorite = favorites.data.items.find(
        (item) => item.productId === productId
      );
      return {
        isFavorite: !!favorite,
        favoriteId: favorite?.favoriteId,
      };
    } catch (error) {
      console.error("즐겨찾기 확인 실패:", error);
      return { isFavorite: false };
    }
  },

  /**
   * recId로 즐겨찾기 삭제 (추천 페이지용)
   */
  async removeFavoriteByRecId(
    recId: number
  ): Promise<FavoriteDeleteResponseDto> {
    console.log("➖ recId로 즐겨찾기 삭제 (실제 API):", recId);

    try {
      // 먼저 모든 즐겨찾기 목록을 가져와서 해당 recId의 favoriteId 찾기
      const favorites = await this.getFavorites();
      const favorite = favorites.data.items.find(
        (item) => item.recId === recId
      );

      if (!favorite) {
        throw new Error(
          `recId ${recId}에 해당하는 즐겨찾기를 찾을 수 없습니다.`
        );
      }

      // 찾은 favoriteId로 삭제
      return await this.removeFavorite(favorite.favoriteId.toString());
    } catch (error) {
      console.error("❌ recId로 즐겨찾기 삭제 실패:", error);
      throw error;
    }
  },
};
