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
        height: "auto",
        position: "relative",
        backgroundColor: "white",
        boxShadow: "0 -1px 3px rgba(0,0,0,0.1)",
        display: "flex",
        alignItems: "center",
      }}
    >
      {/* 푸터 콘텐츠 */}
      <div
        style={{
          width: "100%",
          minHeight: "70px",
          height: "auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          boxSizing: "border-box",
          margin: "0",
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
            padding: "6px 8px",
            color: activeTab === "pattern" ? "rgb(28, 137, 255)" : "#6c757d",
            flex: "1",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
            minHeight: "48px",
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
            margin: "0 12px",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
            flexShrink: 0,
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
            padding: "6px 8px",
            color: activeTab === "profile" ? "rgb(28, 137, 255)" : "#6c757d",
            flex: "1",
            outline: "none",
            WebkitTapHighlightColor: "transparent",
            minHeight: "48px",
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
