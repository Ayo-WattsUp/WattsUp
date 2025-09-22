import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { AppliancesPhoto, AppliancesModelText } from "../../components/atoms";
import ChartRecommenc from "../../components/molecules/ChartRecommend";
import {
  useCreateRecommendation,
  // useMyRecommendations, // 임시로 비활성화
} from "../../../features/recommendation/application/hooks/useRecommendation";

export default function Recommend() {
  const {
    mutate: createRecommendation,
    isPending,
    error,
    data: recommendationData,
  } = useCreateRecommendation();
  // const { data: recommendations, isLoading } = useMyRecommendations(); // 임시로 비활성화

  const handleBackClick = () => {
    window.history.back();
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
        height: "800px",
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
        <div style={{ width: "40px" }}></div>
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

      {/* 추천 결과가 있을 때만 표시 */}
      {recommendationData && !isPending && (
        <>
          {/* 기기 사진 */}
          <AppliancesPhoto />

          {/* 기기 모델명과 가격 */}
          <AppliancesModelText />

          {/* 차트 */}
          <ChartRecommenc />

          {/* 추천 결과 표시 */}
          <div
            style={{
              marginTop: "20px",
              backgroundColor: "white",
              borderRadius: "12px",
              padding: "16px",
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
            }}
          >
            <h3
              style={{
                fontSize: "18px",
                fontWeight: "600",
                marginBottom: "12px",
                color: "#1F2937",
              }}
            >
              추천 기기
            </h3>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>제품명:</strong>{" "}
              {recommendationData.product.name}
            </div>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>브랜드:</strong>{" "}
              {recommendationData.product.brand}
            </div>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>가격:</strong>{" "}
              {recommendationData.product.price.toLocaleString()}원
            </div>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>전력:</strong>{" "}
              {recommendationData.product.powerWatts}W
            </div>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>카테고리:</strong>{" "}
              {recommendationData.product.category}
            </div>
            <div style={{ marginBottom: "8px" }}>
              <strong style={{ color: "#374151" }}>출시일:</strong>{" "}
              {recommendationData.product.releaseDate}
            </div>
            <div style={{ marginBottom: "12px" }}>
              <strong style={{ color: "#374151" }}>추천 이유:</strong>{" "}
              {recommendationData.rationale}
            </div>
            {recommendationData.product.imageUrl && (
              <img
                src={recommendationData.product.imageUrl}
                alt={recommendationData.product.name}
                style={{
                  width: "100%",
                  height: "200px",
                  objectFit: "contain",
                  borderRadius: "8px",
                }}
              />
            )}
          </div>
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
