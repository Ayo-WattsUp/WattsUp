import { Zap, ChartColumn, TruckElectric, UserRound } from "lucide-react";

interface FooterProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export default function Footer({
  activeTab = "home",
  onTabChange,
}: FooterProps) {
  const tabs = [
    {
      id: "home",
      label: "홈",
      icon: Zap,
    },
    {
      id: "analytics",
      label: "분석",
      icon: ChartColumn,
    },
    {
      id: "recommendations",
      label: "추천",
      icon: TruckElectric,
    },
    {
      id: "profile",
      label: "프로필",
      icon: UserRound,
    },
  ];

  return (
    <footer
      style={{
        position: "fixed",
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: "white",
        borderTop: "1px solid #e0e0e0",
        borderTopLeftRadius: "15px",
        borderTopRightRadius: "15px",
        boxShadow: "0 -1px 4px rgba(0, 0, 0, 0.1)",
        zIndex: 1000,
        paddingBottom: "env(safe-area-inset-bottom)", // iOS 안전 영역 고려
      }}
    >
      <nav
        style={{
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          padding: "8px 0",
          maxWidth: "100%",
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
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px 16px",
                backgroundColor: "transparent",
                border: "none",
                borderRadius: "12px",
                cursor: "pointer",
                transition: "all 0.2s ease",
                minWidth: "64px",
                color: isActive ? "#0088FE" : "#6c757d",
                fontFamily:
                  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
              }}
              onTouchStart={(e) => {
                // 터치 피드백을 위한 스타일 변경
                e.currentTarget.style.backgroundColor =
                  "rgba(0, 136, 254, 0.1)";
              }}
              onTouchEnd={(e) => {
                // 터치 종료시 원래 스타일로 복원
                setTimeout(() => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }, 150);
              }}
            >
              <Icon
                size={24}
                strokeWidth={isActive ? 2.5 : 2}
                style={{
                  marginBottom: "4px",
                  color: isActive ? "#0088FE" : "#6c757d",
                }}
              />
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: isActive ? "600" : "400",
                  color: isActive ? "#0088FE" : "#6c757d",
                  lineHeight: "1",
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </footer>
  );
}
