interface StatButtonProps {
  label: string;
  value: string;
  backgroundColor: string;
}

interface UsageButtonsProps {
  weeklyAverageHours?: number;
  mostUsedDay?: string;
  mostUsedDevice?: string;
  isDeviceView?: boolean; // 기기별 뷰인지 구분
  efficiency?: string;
  peakTime?: string;
}

const StatButton = ({ label, value, backgroundColor }: StatButtonProps) => (
  <div
    style={{
      backgroundColor,
      borderRadius: "12px",
      padding: "0",
      width: "110px",
      height: "75px",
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
      // 브라우저 기본 효과 제거
      outline: "none",
      WebkitTapHighlightColor: "transparent",
      WebkitUserSelect: "none",
      MozUserSelect: "none",
      msUserSelect: "none",
      userSelect: "none",
      WebkitAppearance: "none",
      MozAppearance: "none",
      appearance: "none",
    }}
    tabIndex={0} // 키보드 접근성을 위해 추가
    onFocus={(e) => (e.target.style.outline = "none")}
    onMouseDown={(e) => e.preventDefault()}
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
        fontSize: "14px",
        fontFamily: "Paperlogy-3Light",
        color: "white",
        fontWeight: "300",
        textAlign: "center",
        opacity: 0.9,
        lineHeight: 1.1,
      }}
    >
      {label}
    </span>
    <span
      style={{
        fontSize: "24px",
        fontFamily: "Paperlogy-5Medium",
        color: "white",
        fontWeight: "500",
        textAlign: "center",
        textShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",
        whiteSpace: "nowrap",
      }}
    >
      {value}
    </span>
  </div>
);

export default function UsageButtons({
  weeklyAverageHours = 0,
  mostUsedDay = "월",
  mostUsedDevice = "기기",
  isDeviceView = false,
  efficiency = "보통",
  peakTime = "오후",
}: UsageButtonsProps) {
  // 기기 이름을 카테고리로 변환
  const getDeviceCategory = (deviceName: string) => {
    if (deviceName.includes("세탁기")) return "세탁기";
    if (deviceName.includes("TV") || deviceName.includes("스마트TV"))
      return "TV";
    if (deviceName.includes("에어컨")) return "에어컨";
    if (deviceName.includes("냉장고")) return "냉장고";
    // 기본값
    return deviceName.replace(/삼성|LG/g, "").trim();
  };

  const usageStats = isDeviceView
    ? [
        {
          label: "주간 평균 시간",
          value: `${weeklyAverageHours}h`,
          backgroundColor: "#097CFF", // 요청된 색상
        },
        {
          label: "피크 데이",
          value: `${mostUsedDay}요일`,
          backgroundColor: "#44BAFF", // 요청된 색상
        },
        {
          label: "효율성",
          value: efficiency,
          backgroundColor: "#1EEAC1", // 요청된 색상
        },
        {
          label: "주 이용 시간",
          value: peakTime,
          backgroundColor: "#020950", // 요청된 색상
        },
      ]
    : [
        {
          label: "주간 평균 시간",
          value: `${weeklyAverageHours}h`,
          backgroundColor: "#097CFF", // 요청된 색상
        },
        {
          label: "피크 데이",
          value: `${mostUsedDay}요일`,
          backgroundColor: "#44BAFF", // 요청된 색상
        },
        {
          label: "주 이용 시간",
          value: peakTime,
          backgroundColor: "#020950", // 요청된 색상
        },
        {
          label: "최다 이용 기기",
          value: getDeviceCategory(mostUsedDevice),
          backgroundColor: "#1EEAC1", // 요청된 색상
        },
      ];

  return (
    <div
      className="usage-buttons-scroll"
      style={{
        display: "flex",
        gap: "10px",
        overflowX: "auto",
        overflowY: "visible",
        width: "100%",
        height: "100%",
        alignItems: "center",
        padding: 0,
        margin: 0,
        backgroundColor: "transparent",
        // 스크롤 동작 개선
        scrollBehavior: "smooth",
        WebkitOverflowScrolling: "touch",
        // 스크롤바 숨김
        scrollbarWidth: "none",
        msOverflowStyle: "none",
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

      {/* 스크롤바 숨기기 */}
      <style>{`
        .usage-buttons-scroll::-webkit-scrollbar {
          display: none !important;
          width: 0 !important;
          height: 0 !important;
        }
        .usage-buttons-scroll::-webkit-scrollbar-track {
          display: none !important;
        }
        .usage-buttons-scroll::-webkit-scrollbar-thumb {
          display: none !important;
        }
        .usage-buttons-scroll {
          -ms-overflow-style: none !important;
          scrollbar-width: none !important;
        }
      `}</style>
    </div>
  );
}
