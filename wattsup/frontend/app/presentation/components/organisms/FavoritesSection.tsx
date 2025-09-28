import React from "react";
import { TruckIcon } from "lucide-react";
import CardTitle from "../atoms/CardTitle";
import FavoriteItem from "../molecules/FavoriteItem";

interface FavoritesSectionProps {
  favoritesData?: {
    data?: {
      items?: Array<{
        productId?: number;
        recId: number;
        productName?: string;
        productImageUrl?: string;
      }>;
    };
  };
  isLoading?: boolean;
  onRemoveFavorite: (productId: number | undefined) => void;
  onProductClick: (recId: number) => void;
  isRemoving?: boolean;
}

export default function FavoritesSection({
  favoritesData,
  isLoading,
  onRemoveFavorite,
  onProductClick,
  isRemoving = false,
}: FavoritesSectionProps) {
  return (
    <>
      {/* 찜한 기기 제목 영역 */}
      <div
        style={{
          height: "50px",
          padding: "0px 15px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <CardTitle
          icon={<TruckIcon size={22} color="black" />}
          title="찜한 기기"
          textColor="black"
        />
      </div>

      {/* 찜한 기기 목록 영역 */}
      <div
        style={{
          display: "flex",
          gap: "10px",
          width: "100%",
          paddingLeft: "15px",
          paddingRight: "10px",
          alignItems: "center",
          height: "110px",
          overflowX: "auto",
          overflowY: "visible",
        }}
      >
        {isLoading ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "90px",
              fontSize: "14px",
              color: "#666",
            }}
          >
            즐겨찾기 목록 로딩 중...
          </div>
        ) : favoritesData?.data?.items &&
          favoritesData.data.items.length > 0 ? (
          favoritesData.data.items.map((item, index) => (
            <FavoriteItem
              key={item.productId || `favorite-${index}`}
              item={item}
              onRemove={onRemoveFavorite}
              onClick={onProductClick}
              isRemoving={isRemoving}
            />
          ))
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              height: "90px",
              fontSize: "14px",
              color: "#666",
            }}
          >
            즐겨찾기한 제품이 없습니다
          </div>
        )}
      </div>
    </>
  );
}
