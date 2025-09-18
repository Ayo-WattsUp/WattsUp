interface StatButtonProps {
  label: string;
  value: string;
  backgroundColor: string;
}

const StatButton = ({ label, value, backgroundColor }: StatButtonProps) => (
  <div
    style={{
      backgroundColor,
      borderRadius: "16px",
      padding: "16px 20px",
      minWidth: "120px",
      flexShrink: 0,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "4px",
      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
      border: "1px solid rgba(255, 255, 255, 0.2)",
      cursor: "pointer",
      transition: "transform 0.2s ease, box-shadow 0.2s ease",
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-2px)";
      e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "translateY(0)";
      e.currentTarget.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.1)";
    }}
  >
    <span
      style={{
        fontSize: "12px",
        color: "white",
        fontWeight: "500",
        textAlign: "center",
        opacity: 0.9,
        lineHeight: 1.2,
      }}
    >
      {label}
    </span>
    <span
      style={{
        fontSize: "16px",
        color: "white",
        fontWeight: "700",
        textAlign: "center",
        textShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",
      }}
    >
      {value}
    </span>
  </div>
);

export default function UsageButtons() {
  // Mock 데이터 - 실제로는 API에서 가져와야 함
  const usageStats = [
    {
      label: "주간 사용 시간",
      value: "234h",
      backgroundColor: "#6366f1", // 인디고
    },
    {
      label: "피크 데이",
      value: "토요일",
      backgroundColor: "#8b5cf6", // 보라
    },
    {
      label: "최다 이용 기기",
      value: "세탁기",
      backgroundColor: "#06b6d4", // 시안
    },
    {
      label: "주 이용 시간",
      value: "오후",
      backgroundColor: "#10b981", // 에메랄드
    },
  ];

  return (
    <div style={{ margin: "16px" }}>
      {/* 사용량 통계 버튼들 - 가로 스크롤 */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          overflowX: "auto",
          paddingBottom: "8px",
          paddingTop: "4px",
          // 스크롤 동작 개선
          scrollBehavior: "smooth",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {usageStats.map((stat, index) => (
          <StatButton
            key={index}
            label={stat.label}
            value={stat.value}
            backgroundColor={stat.backgroundColor}
          />
        ))}
      </div>

      {/* 전역 스타일 */}
      <style>{`
        /* 스크롤바 스타일링 */
        div[style*="overflowX"]::-webkit-scrollbar {
          height: 4px;
        }
        div[style*="overflowX"]::-webkit-scrollbar-track {
          background: transparent;
          border-radius: 2px;
        }
        div[style*="overflowX"]::-webkit-scrollbar-thumb {
          background-color: #cbd5e1;
          border-radius: 2px;
        }
        div[style*="overflowX"]::-webkit-scrollbar-thumb:hover {
          background-color: #94a3b8;
        }

        /* Firefox 스크롤바 */
        div[style*="overflowX"] {
          scrollbar-width: thin;
          scrollbar-color: #cbd5e1 transparent;
        }
      `}</style>
    </div>
  );
}
