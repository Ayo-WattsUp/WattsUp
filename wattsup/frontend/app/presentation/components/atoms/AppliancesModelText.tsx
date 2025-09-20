interface AppliancesModelTextProps {
  modelName?: string;
  price?: string;
  className?: string;
}

export default function AppliancesModelText({ 
  modelName = "기기 모델 명",
  price = "300,000원",
  className = "" 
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
          fontFamily: "Paperlogy-5Medium"
        }}
      >
        {modelName}
      </div>
      <div 
        style={{
          fontSize: "16px",
          fontWeight: "500",
          marginLeft: "8px",
          color: "#6B7280",
          fontFamily: "Paperlogy-4Regular"
        }}
      >
        {price}
      </div>
    </div>
  );
}