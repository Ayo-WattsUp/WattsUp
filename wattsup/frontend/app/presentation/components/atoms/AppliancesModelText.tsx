interface AppliancesModelTextProps {
  modelName?: string;
  price?: string;
  className?: string;
  product?: {
    name: string;
    brand: string;
    price: number;
    powerWatts: number;
    category: string;
    releaseDate: string;
  };
  rationale?: string; // rationale을 별도로 받도록 수정
}

export default function AppliancesModelText({
  modelName = "기기 모델 명",
  price = "300,000원",
  className = "",
  product,
  rationale, // rationale 추가
}: AppliancesModelTextProps) {
  return (
    <div className={className} style={{ marginBottom: "24px" }}>
      <div
        style={{
          fontSize: "18px",
          fontWeight: "600",
          marginLeft: "8px",
          color: "#1F2937",
          marginBottom: "8px",
          fontFamily: "Paperlogy-5Medium",
        }}
      >
        {product ? product.name : modelName}
      </div>
      <div
        style={{
          fontSize: "16px",
          fontWeight: "500",
          marginLeft: "8px",
          color: "#6B7280",
          fontFamily: "Paperlogy-4Regular",
          marginBottom: "12px",
        }}
      >
        {product ? `${product.price.toLocaleString()}원` : price}
      </div>

      {product && (
        <div style={{ marginLeft: "8px" }}>
          <div style={{ marginBottom: "8px" }}>
            <strong style={{ color: "#374151" }}>브랜드:</strong>{" "}
            <span style={{ color: "#6B7280" }}>{product.brand}</span>
          </div>
          <div style={{ marginBottom: "8px" }}>
            <strong style={{ color: "#374151" }}>전력:</strong>{" "}
            <span style={{ color: "#6B7280" }}>{product.powerWatts}W</span>
          </div>
          <div style={{ marginBottom: "8px" }}>
            <strong style={{ color: "#374151" }}>카테고리:</strong>{" "}
            <span style={{ color: "#6B7280" }}>{product.category}</span>
          </div>
          <div style={{ marginBottom: "8px" }}>
            <strong style={{ color: "#374151" }}>출시일:</strong>{" "}
            <span style={{ color: "#6B7280" }}>{product.releaseDate}</span>
          </div>
          {rationale && (
            <div style={{ marginBottom: "12px" }}>
              <strong style={{ color: "#374151" }}>추천 이유:</strong>{" "}
              <span style={{ color: "#6B7280" }}>{rationale}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
