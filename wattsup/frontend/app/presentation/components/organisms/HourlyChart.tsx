interface HourlyData {
  hour: number;
  usage: number;
  isPeak?: boolean;
}

interface HourlyPowerChartProps {
  data: HourlyData[];
  unit: string;
  maxUsage: number;
}

export default function HourlyPowerChart({
  data,
  unit,
  maxUsage,
}: HourlyPowerChartProps) {
  const getBarHeight = (usage: number) => {
    return (usage / maxUsage) * 100;
  };

  const getBarColor = (usage: number, isPeak?: boolean) => {
    if (isPeak) return "#f44336";
    if (usage > maxUsage * 0.7) return "#ff9800";
    if (usage > maxUsage * 0.4) return "#ffc107";
    return "#4caf50";
  };

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "12px",
        padding: "20px",
        margin: "16px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        border: "1px solid #f0f0f0",
      }}
    >
      {/* 헤더 */}
      <h2
        style={{
          fontSize: "18px",
          fontWeight: "600",
          color: "#333",
          margin: "0 0 20px 0",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        시간대별 전력 사용량
      </h2>

      {/* 차트 영역 */}
      <div
        style={{
          display: "flex",
          alignItems: "end",
          justifyContent: "space-between",
          height: "200px",
          padding: "0 8px",
          borderBottom: "1px solid #e0e0e0",
          marginBottom: "12px",
        }}
      >
        {data.map((item, index) => (
          <div
            key={index}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              flex: 1,
              maxWidth: "24px",
            }}
          >
            {/* 막대 그래프 */}
            <div
              style={{
                width: "16px",
                height: `${getBarHeight(item.usage)}%`,
                backgroundColor: getBarColor(item.usage, item.isPeak),
                borderRadius: "2px 2px 0 0",
                marginBottom: "8px",
                minHeight: "4px",
                transition: "all 0.3s ease",
              }}
              title={`${item.hour}시: ${item.usage} ${unit}`}
            />

            {/* 시간 라벨 */}
            <span
              style={{
                fontSize: "12px",
                color: "#666",
                fontWeight: "500",
                writingMode: "horizontal-tb",
              }}
            >
              {item.hour}시
            </span>
          </div>
        ))}
      </div>

      {/* 범례 */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "16px",
          fontSize: "12px",
          color: "#666",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <div
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "#4caf50",
              borderRadius: "2px",
            }}
          />
          <span>낮음</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <div
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "#ffc107",
              borderRadius: "2px",
            }}
          />
          <span>보통</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <div
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "#ff9800",
              borderRadius: "2px",
            }}
          />
          <span>높음</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <div
            style={{
              width: "12px",
              height: "12px",
              backgroundColor: "#f44336",
              borderRadius: "2px",
            }}
          />
          <span>최대</span>
        </div>
      </div>
    </div>
  );
}
