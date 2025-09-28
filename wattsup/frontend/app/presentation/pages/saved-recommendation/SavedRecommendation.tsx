import { ArrowLeft, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { AppliancesPhoto, AppliancesModelText } from "../../components/atoms";
import ChartRecommend from "../../components/molecules/ChartRecommend";
import { useSavedRecommendation } from "../../../features/recommendation/application/hooks/useSavedRecommendation";
import { useFavoriteToggle } from "../../../features/favorite/application/hooks/useFavorite";

export default function SavedRecommendation() {
  const [recId, setRecId] = useState<number>(0);

  // URL 파라미터에서 recId 추출
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const recIdParam = urlParams.get("recId");
    if (recIdParam) {
      setRecId(parseInt(recIdParam));
    }
  }, []);

  // 저장된 추천 데이터 조회
  const {
    data: savedRecommendationResponse,
    isLoading: isLoadingSaved,
    error: savedError,
  } = useSavedRecommendation(recId);

  const recommendationData = savedRecommendationResponse?.data;

  // 즐겨찾기 기능 - 추천 데이터가 있을 때만 활성화
  const {
    isFavorite,
    isLoading: favoriteLoading,
    toggleFavorite,
    error: favoriteError,
  } = useFavoriteToggle(recommendationData?.id || 0);

  const handleBackClick = () => {
    window.history.back();
  };

  const handleFavoriteClick = () => {
    if (recommendationData?.product?.id) {
      toggleFavorite();
    }
  };

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      {/* 헤더 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: "24px",
          paddingTop: "8px",
        }}
      >
        <button
          onClick={handleBackClick}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ArrowLeft size={24} color="#374151" />
        </button>
        <h1
          style={{
            flex: 1,
            textAlign: "center",
            fontSize: "18px",
            fontWeight: "600",
            color: "#1F2937",
            fontFamily: "Paperlogy-5Medium",
            margin: 0,
          }}
        >
          {isLoadingSaved ? "추천 로딩 중..." : "저장된 추천"}
        </h1>
        <button
          onClick={handleFavoriteClick}
          disabled={favoriteLoading || !recommendationData?.product?.id}
          style={{
            background: "none",
            border: "none",
            cursor:
              favoriteLoading || !recommendationData?.product?.id
                ? "not-allowed"
                : "pointer",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity:
              favoriteLoading || !recommendationData?.product?.id ? 0.5 : 1,
          }}
        >
          <Star
            size={24}
            color="#FFD700"
            fill={isFavorite ? "#FFD700" : "none"}
          />
        </button>
        <div style={{ width: "5px" }}></div>
      </div>

      {/* 로딩 상태 */}
      {isLoadingSaved && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
          }}
        >
          저장된 추천을 불러오고 있습니다...
        </div>
      )}

      {/* 에러 상태 */}
      {savedError && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#EF4444",
            backgroundColor: "#FEF2F2",
            borderRadius: "8px",
            margin: "20px 0",
          }}
        >
          저장된 추천 로딩에 실패했습니다: {savedError.message}
        </div>
      )}

      {/* 즐겨찾기 에러 상태 */}
      {favoriteError && (
        <div
          style={{
            textAlign: "center",
            padding: "20px",
            fontSize: "14px",
            color: "#EF4444",
            backgroundColor: "#FEF2F2",
            borderRadius: "8px",
            margin: "10px 0",
          }}
        >
          즐겨찾기 처리에 실패했습니다: {favoriteError.message}
        </div>
      )}

      {/* 추천 결과가 있을 때만 표시 */}
      {recommendationData && !isLoadingSaved && (
        <>
          {/* 기기 사진 */}
          <AppliancesPhoto
            imageUrl={recommendationData.product?.imageUrl || ""}
            productName={recommendationData.product?.name || ""}
          />
          {/* 추천 결과 표시 */}
          <div
            style={{
              marginTop: "20px",
              marginBottom: "20px",
              backgroundColor: "white",
              borderRadius: "10px",
              padding: "16px",
            }}
          >
            {/* 기기 모델명과 가격 */}
            <AppliancesModelText
              product={recommendationData.product}
              rationale={recommendationData.rationale || ""}
            />
          </div>

          {/* 차트 */}
          <ChartRecommend />

          {/* 받아온 응답 데이터 디버그용 표시 */}
          <div
            style={{
              marginTop: "20px",
              backgroundColor: "white",
              borderRadius: "8px",
              padding: "16px",
              border: "1px solid #E5E7EB",
            }}
          >
            <h3
              style={{
                fontSize: "14px",
                fontWeight: "600",
                marginBottom: "8px",
                color: "#374151",
              }}
            >
              📋 받아온 응답 데이터 (디버그용)
            </h3>
            <pre
              style={{
                fontSize: "11px",
                color: "#6B7280",
                backgroundColor: "#F3F4F6",
                padding: "8px",
                borderRadius: "4px",
                overflow: "auto",
                maxHeight: "200px",
                whiteSpace: "pre-wrap",
              }}
            >
              {JSON.stringify(savedRecommendationResponse, null, 2)}
            </pre>
          </div>
        </>
      )}

      {/* recId가 없는 경우 */}
      {!recId && !isLoadingSaved && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
          }}
        >
          추천 ID가 필요합니다. URL에 ?recId=숫자 를 추가해주세요.
        </div>
      )}
    </div>
  );
}
