import React from "react";
import { Star } from "lucide-react";

interface FavoriteItemProps {
  item: {
    productId?: number;
    recId: number;
    productName?: string;
    productImageUrl?: string;
  };
  onRemove: (productId: number | undefined) => void;
  onClick: (recId: number) => void;
  isRemoving?: boolean;
}

export default function FavoriteItem({
  item,
  onRemove,
  onClick,
  isRemoving = false,
}: FavoriteItemProps) {
  // recId가 2인 경우 이미지를 강제로 교체
  const imageUrl =
    item.recId === 2
      ? "https://img.danawa.com/prod_img/500000/980/702/img/93702980_1.jpg"
      : item.productImageUrl;

  // 디버깅용 로그
  console.log("🖼️ FavoriteItem 렌더링:", {
    recId: item.recId,
    originalImageUrl: item.productImageUrl,
    finalImageUrl: imageUrl,
    isRecId2: item.recId === 2,
  });

  return (
    <div
      style={{
        position: "relative",
        flexShrink: 0,
        width: "90px",
        height: "90px",
      }}
    >
      {/* 제품 이미지 영역 */}
      <div
        onClick={() => onClick(item.recId)}
        style={{
          width: "90px",
          height: "90px",
          backgroundColor: "#f5f5f5",
          border: "1px solid #e0e0e0",
          borderRadius: "8px",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: imageUrl ? `url(${imageUrl})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {!imageUrl && (
          <div
            style={{
              fontSize: "12px",
              color: "#666",
              textAlign: "center",
              padding: "5px",
            }}
          >
            {item.productName}
          </div>
        )}
      </div>

      {/* 노란 별 아이콘 */}
      <button
        onClick={() => item.productId && onRemove(item.productId)}
        disabled={isRemoving || !item.productId}
        style={{
          position: "absolute",
          top: "5px",
          right: "5px",
          background: "rgba(255, 255, 255, 0.8)",
          border: "none",
          borderRadius: "50%",
          cursor: isRemoving ? "not-allowed" : "pointer",
          padding: "2px",
          width: "20px",
          height: "20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: isRemoving ? 0.5 : 1,
        }}
      >
        <Star size={12} fill="#FFD700" color="#FFD700" />
      </button>
    </div>
  );
}
