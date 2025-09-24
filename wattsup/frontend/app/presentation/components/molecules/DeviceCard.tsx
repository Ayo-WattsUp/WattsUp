interface DeviceCardProps {
  name: string;
  isOn: boolean;
  onClick?: () => void;
}

export default function DeviceCard({ name, isOn, onClick }: DeviceCardProps) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "150px",
        height: "110px",
        backgroundColor: isOn ? "#0088FE" : "#ffffff",
        border: "1px solid #e0e0e0",
        borderRadius: "12px",
        padding: "10px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        boxShadow: "0 1px 1px rgba(0,0,0,0.1)",
        transition: "all 0.2s ease",
      }}
    >
      {/* 이미지 영역 - W 90 H 60 */}
      <div
        style={{
          width: "90px",
          height: "60px",
          backgroundColor: "white",
          border: "1px solid #e0e0e0",
          marginBottom: "8px",
        }}
      />

      {/* 디바이스 이름 */}
      <span
        style={{
          fontFamily: "Paperlogy-4Regular, sans-serif",
          fontSize: "16px",
          color: isOn ? "white" : "#374151",
          textAlign: "center",
          lineHeight: "1",
        }}
      >
        {name}
      </span>
    </button>
  );
}
