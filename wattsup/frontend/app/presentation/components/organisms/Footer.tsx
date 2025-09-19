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
      id: "home",
      label: "홈",
      icon: House,
    },
    {
      id: "device",
      label: "기기",
      icon: Zap,
    },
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
          boxShadow: "0 -2px 8px rgba(0,0,0,0.1)",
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
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange?.(tab.id)}
              style={{
                flex: "1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0",
                color: isActive ? "#0088FE" : "#6c757d",
              }}
            >
              <Icon
                size={16}
                strokeWidth={isActive ? 2.5 : 2}
                color={isActive ? "#0088FE" : "#6c757d"}
              />
              <span style={{
                fontSize: "10px",
                fontFamily: "Paperlogy-5Medium, sans-serif",
                fontWeight: isActive ? "600" : "400",
                color: isActive ? "#0088FE" : "#6c757d",
                marginTop: "2px",
              }}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
