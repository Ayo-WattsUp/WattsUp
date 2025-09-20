import { ArrowLeft } from "lucide-react";
import { AppliancesPhoto, AppliancesModelText } from "../../components/atoms";
import ChartRecommenc from "../../components/molecules/ChartRecommend";

export default function Recommend() {
  const handleBackClick = () => {
    window.history.back();
  };

  return (
    <div 
      style={{
        width: "400px",
        height: "800px",
        margin: "0 auto",
        minHeight: "100vh",
        // background: "linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)",
        backgroundColor: "#f8f9fa",
        padding: "16px"
      }}
    >
      {/* 헤더 */}
      <div 
        style={{
          display: "flex",
          alignItems: "center",
          marginBottom: "24px",
          paddingTop: "8px"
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
            justifyContent: "center"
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
            margin: 0
          }}
        >
          추천 기기 이름
        </h1>
        <div style={{ width: "40px" }}></div>
      </div>

      {/* 기기 사진 */}
      <AppliancesPhoto />

      {/* 기기 모델명과 가격 */}
      <AppliancesModelText />

      {/* 차트 */}
      <ChartRecommenc />
    </div>
  );
}