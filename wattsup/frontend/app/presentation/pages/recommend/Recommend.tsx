import { ArrowLeft, Star } from "lucide-react";
import { useEffect } from "react";
import { AppliancesPhoto, AppliancesModelText } from "../../components/atoms";
import ChartRecommend from "../../components/molecules/ChartRecommend";
import {
  useCreateRecommendation,
  // useMyRecommendations, // 임시로 비활성화
} from "../../../features/recommendation/application/hooks/useRecommendation";
import { useFavoriteToggle } from "../../../features/favorite/application/hooks/useFavorite";

export default function Recommend() {
  const {
    mutate: createRecommendation,
    isPending,
    error,
    data: recommendationData,
  } = useCreateRecommendation();
  // const { data: recommendations, isLoading } = useMyRecommendations(); // 임시로 비활성화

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
    if (recommendationData?.product.id) {
      toggleFavorite();
    }
  };

  // URL 파라미터에서 deviceId 추출하고 자동으로 추천 생성
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const deviceId = urlParams.get("deviceId");

    if (deviceId) {
      // userId는 임시로 1로 설정 (실제로는 현재 로그인한 사용자 ID 사용)
      const userId = 1;
      // 자동으로 추천 생성
      createRecommendation({ userId, deviceId: parseInt(deviceId) });
    }
  }, []);

  return (
    <div
      style={{
        width: "400px",
        height: "810px",
        margin: "0 auto",
        minHeight: "100vh",
        backgroundColor: "#f8f9fa",
        padding: "16px",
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
          {isPending ? "추천 생성 중..." : "추천 기기"}
        </h1>
        <button
          onClick={handleFavoriteClick}
          disabled={favoriteLoading || !recommendationData?.product.id}
          style={{
            background: "none",
            border: "none",
            cursor:
              favoriteLoading || !recommendationData?.product.id
                ? "not-allowed"
                : "pointer",
            padding: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity:
              favoriteLoading || !recommendationData?.product.id ? 0.5 : 1,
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
      {isPending && (
        <div
          style={{
            textAlign: "center",
            padding: "40px",
            fontSize: "16px",
            color: "#6B7280",
          }}
        >
          추천을 생성하고 있습니다...
        </div>
      )}

      {/* 에러 상태 */}
      {error && (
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
          추천 생성에 실패했습니다: {error.message}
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
      {recommendationData && !isPending && (
        <>
          {/* 기기 사진 */}
          <AppliancesPhoto
            imageUrl={recommendationData.product.imageUrl}
            productName={recommendationData.product.name}
          />
          {/* 추천 결과 표시 */}
          <div
            style={{
              marginTop: "20px",
              marginBottom: "20px",
              backgroundColor: "white",
              borderRadius: "10px",
              padding: "16px",
              // boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
            }}
          >
            {/* 기기 모델명과 가격 */}
            <AppliancesModelText
              product={recommendationData.product}
              rationale={recommendationData.rationale}
            />
          </div>

          {/* 차트 */}
          <ChartRecommend />

          {/* 추천 결과 표시 */}
        </>
      )}

      {/* 추천 목록은 임시로 비활성화 */}
      {/* 
      {!isPending && !error && (
        <div style={{ marginTop: "20px" }}>
          <h3
            style={{
              fontSize: "16px",
              fontWeight: "600",
              marginBottom: "12px",
            }}
          >
            내 추천 목록
          </h3>
          {isLoading ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              추천 목록 로딩 중...
            </div>
          ) : (
            <div>
              {recommendations?.map((rec) => (
                <div
                  key={rec.id}
                  style={{
                    border: "1px solid #E5E7EB",
                    borderRadius: "8px",
                    padding: "12px",
                    marginBottom: "8px",
                    backgroundColor: "white",
                  }}
                >
                  <div style={{ fontWeight: "600", marginBottom: "4px" }}>
                    {rec.product.name}
                  </div>
                  <div style={{ color: "#6B7280", fontSize: "14px" }}>
                    {rec.product.brand} • {rec.product.price.toLocaleString()}원
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#9CA3AF",
                      marginTop: "4px",
                    }}
                  >
                    {rec.rationale}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      */}
    </div>
  );
}
