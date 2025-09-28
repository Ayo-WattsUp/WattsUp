import { Zap, ChartColumn, House, UserRound } from "lucide-react";

interface FooterProps {
  isHome?: boolean;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export default function Footer({
  isHome = false,
  activeTab = "home",
  onTabChange,
}: FooterProps) {
  const tabs = [
    {
      id: "pattern",
      label: "패턴",
      icon: ChartColumn,
    },
    {
      id: "profile",
      label: "프로필",
      icon: UserRound,
    },
  ];

  return (
    <div
      style={{
        width: "100%",
        height: "60px",
        position: "relative",
      }}
    >
      {/* 푸터 배경 */}
      <div
        style={{
          position: "absolute",
          bottom: "-20px",
          left: isHome ? "0px" : "-20px",
          width: "400px",
          height: "80px",
          backgroundColor: "white",
          boxShadow: "0 -1px 3px rgba(0,0,0,0.1)",
        }}
      />
      {/* 푸터 콘텐츠 */}
      <div
        style={{
          width: isHome ? "360px" : "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px",
          boxSizing: "border-box",
          position: "relative",
          zIndex: 1,
          margin: isHome ? "0 20px" : "0",
        }}
      >
        {/* 왼쪽 패턴 버튼 */}
        <button
          onClick={() => onTabChange?.("pattern")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
            border: "none",
            cursor: "pointer",
            padding: "0",
            color: activeTab === "pattern" ? "rgb(28, 137, 255)" : "#6c757d",
            flex: "1",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
          }}
        >
          <ChartColumn
            size={18}
            strokeWidth={activeTab === "pattern" ? 2.5 : 2}
            color={activeTab === "pattern" ? "rgb(28, 137, 255)" : "#6c757d"}
          />
          <span
            style={{
              fontSize: "12px",
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontWeight: activeTab === "pattern" ? "500" : "400",
              color: activeTab === "pattern" ? "rgb(28, 137, 255)" : "#6c757d",
              marginTop: "4px",
            }}
          >
            패턴
          </span>
        </button>

        {/* 가운데 홈 버튼 (동그란) */}
        <button
          onClick={() => onTabChange?.("home")}
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            backgroundColor:
              activeTab === "home" ? "rgb(28, 137, 255)" : "rgb(255, 255, 255)",
            border: "none",
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
            margin: "0 18px",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
          }}
        >
          <House
            size={18}
            strokeWidth={2}
            color={activeTab === "home" ? "white" : "#6c757d"}
          />
          <span
            style={{
              fontSize: "12px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              fontWeight: activeTab === "home" ? "500" : "400",
              color: activeTab === "home" ? "white" : "#6c757d",
              marginTop: "3px",
            }}
          >
            홈
          </span>
        </button>

        {/* 오른쪽 프로필 버튼 */}
        <button
          onClick={() => onTabChange?.("profile")}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
            border: "none",
            cursor: "pointer",
            padding: "0",
            color: activeTab === "profile" ? "rgb(28, 137, 255)" : "#6c757d",
            flex: "1",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
          }}
        >
          <UserRound
            size={18}
            strokeWidth={activeTab === "profile" ? 2.5 : 2}
            color={activeTab === "profile" ? "rgb(28, 137, 255)" : "#6c757d"}
          />
          <span
            style={{
              fontSize: "12px",
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontWeight: activeTab === "profile" ? "500" : "400",
              color: activeTab === "profile" ? "rgb(28, 137, 255)" : "#6c757d",
              marginTop: "4px",
            }}
          >
            프로필
          </span>
        </button>
      </div>
    </div>
  );
}
