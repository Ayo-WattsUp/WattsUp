interface BadgeProps {
  title: string;
  description: string;
  icon: string;
  color: "gold" | "silver" | "bronze" | "green" | "blue" | "purple";
  className?: string;
}

const colorStyles = {
  gold: {
    background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)",
    border: "2px solid #FFD700",
    textColor: "#B8860B",
  },
  silver: {
    background: "linear-gradient(135deg, #C0C0C0 0%, #A8A8A8 100%)",
    border: "2px solid #C0C0C0",
    textColor: "#696969",
  },
  bronze: {
    background: "linear-gradient(135deg, #CD7F32 0%, #B87333 100%)",
    border: "2px solid #CD7F32",
    textColor: "#8B4513",
  },
  green: {
    background: "linear-gradient(135deg, #4CAF50 0%, #45a049 100%)",
    border: "2px solid #4CAF50",
    textColor: "#2E7D32",
  },
  blue: {
    background: "linear-gradient(135deg, #2196F3 0%, #1976D2 100%)",
    border: "2px solid #2196F3",
    textColor: "#1565C0",
  },
  purple: {
    background: "linear-gradient(135deg, #9C27B0 0%, #7B1FA2 100%)",
    border: "2px solid #9C27B0",
    textColor: "#6A1B9A",
  },
};

export default function Badge({
  // title,
  // description,
  // icon,
  color,
  className = "",
}: BadgeProps) {
  const style = colorStyles[color];

  // style이 undefined인 경우 기본값 설정
  if (!style) {
    console.error(
      `Invalid color: ${color}. Available colors:`,
      Object.keys(colorStyles)
    );
    return null;
  }

  return (
    <div
      className={`rounded-xl ${className}`}
      style={{
        background: style.background,
        border: style.border,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        position: "relative",
        overflow: "hidden",
        height: "140px",
        padding: "10px",
        display: "flex",
        alignItems: "center",
      }}
    >
      {/* 좌측 흰 박스 */}
      <div
        style={{
          width: "50%",
          height: "100%",
          backgroundColor: "white",
          borderRadius: "8px",
          marginRight: "10px",
        }}
      />

      {/* 우측 텍스트 영역 */}
      <div
        style={{
          width: "50%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-end",
        }}
      >
        <h3
          style={{
            fontSize: "24px",
            fontFamily: "Paperlogy-4Regular",
            fontWeight: "400",
            color: "white",
            margin: 0,
            marginBottom: "8px",
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.3)",
            textAlign: "right",
          }}
        >
          우리집은
        </h3>
        <p
          style={{
            fontSize: "40px",
            fontFamily: "Paperlogy-7Bold",
            fontWeight: "700",
            color: "white",
            margin: 0,
            lineHeight: 1,
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",
            textAlign: "right",
          }}
        >
          파워유저
        </p>
      </div>
    </div>
  );
}
