interface BadgeProps {
  title: string;
  description: string;
  icon: string;
  color: "gold" | "silver" | "bronze" | "green" | "blue" | "purple";
  className?: string;
  mostUsedDevice?: string; // 최다 이용 기기 추가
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
  mostUsedDevice,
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

  // 최다 이용 기기에 따른 동적 텍스트 생성
  const getDeviceText = (device: string) => {
    switch (device) {
      case "건조기":
        return "습기 헌터";
      case "세탁기":
        return "버블 마스터";
      case "TV":
        return "드라마 덕후";
      case "에어컨":
        return "북극으로";
      default:
        return "파워유저";
    }
  };

  // 최다 이용 기기에 따른 동적 이미지 생성
  const getDeviceImage = (device: string) => {
    switch (device) {
      case "에어컨":
        return "/images/polarbear.png";
      case "건조기":
        return "/images/dry.png";
      case "세탁기":
        return "/images/clothes.png";
      case "TV":
        return "/images/popcorn.png";
      default:
        return "/images/popcorn.png"; // 기본값
    }
  };

  const deviceText = mostUsedDevice
    ? getDeviceText(mostUsedDevice)
    : "파워유저";
  const deviceImage = mostUsedDevice
    ? getDeviceImage(mostUsedDevice)
    : "/images/popcorn.png";

  return (
    <div
      className={`rounded-xl ${className}`}
      style={{
        background:
          "linear-gradient(135deg, #4338ca 0%, #312e81 50%, #1e1b4b 100%)", // 남색 계열 그라데이션 (반전)
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        position: "relative",
        overflow: "hidden",
        height: "160px", // 높이 증가
        padding: "10px",
        display: "flex",
        alignItems: "center",
      }}
    >
      {/* 좌측 이미지 영역 */}
      <div
        style={{
          width: "45%", // 이미지 영역 크기 조정
          height: "100%",
          backgroundColor: "transparent", // 배경색 제거
          borderRadius: "8px",
          marginRight: "10px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <img
          src={deviceImage}
          alt={deviceText}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
            // 특정 기기들의 이미지 크기 조정
            ...(deviceText === "습기 헌터" || deviceText === "북극으로"
              ? {
                  width: "120%",
                  height: "120%",
                }
              : {}),
          }}
        />
      </div>

      {/* 우측 텍스트 영역 */}
      <div
        style={{
          width: "55%", // 텍스트 영역 크기 조정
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
          {deviceText}
        </p>
      </div>
    </div>
  );
}
