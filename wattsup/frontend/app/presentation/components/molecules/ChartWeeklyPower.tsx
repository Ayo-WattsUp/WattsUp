import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface ChartTotalProps {
  chartData?: { day: string; usage: number }[];
  deviceName?: string;
}

export default function ChartTotal({
  chartData = [],
  deviceName = "",
}: ChartTotalProps) {
  const chartColor = "rgb(59, 237, 213)";

  // 기기별 최적화된 Y축 범위 계산
  const calculateYAxisRange = (
    data: { day: string; usage: number }[],
    device: string
  ) => {
    if (data.length === 0) return { min: 0, max: 100 };

    const values = data.map((d) => d.usage);
    const minUsage = Math.min(...values);
    const maxUsage = Math.max(...values);

    // 기기별 특성에 따른 최적화
    if (device.includes("세탁기")) {
      // 세탁기: 0과 높은값의 차이가 큰 패턴
      return {
        min: 0,
        max: Math.max(Math.ceil((maxUsage * 1.2) / 5) * 5, 20), // 최소 20, 5단위로 올림
      };
    } else if (device.includes("냉장고")) {
      // 냉장고: 일정한 값들이 작은 범위에서 변동
      const range = maxUsage - minUsage;
      const padding = Math.max(range * 0.3, 5); // 최소 5의 패딩
      return {
        min: Math.max(0, Math.floor((minUsage - padding) / 5) * 5),
        max: Math.ceil((maxUsage + padding) / 5) * 5,
      };
    } else if (device.includes("TV")) {
      // TV: 중간 정도의 변동
      const padding = Math.max((maxUsage - minUsage) * 0.2, 3);
      return {
        min: Math.max(0, Math.floor((minUsage - padding) / 5) * 5),
        max: Math.ceil((maxUsage + padding) / 5) * 5,
      };
    } else {
      // 에어컨 등 기타: 넓은 범위의 변동
      const range = maxUsage - minUsage;
      const padding = Math.max(range * 0.15, 10);
      return {
        min: Math.max(0, Math.floor((minUsage - padding) / 10) * 10),
        max: Math.ceil((maxUsage + padding) / 10) * 10,
      };
    }
  };

  const { min: yAxisMin, max: yAxisMax } = calculateYAxisRange(
    chartData,
    deviceName
  );

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "16px",
        padding: "12px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        border: "1px solid #f0f0f0",
        height: "300px",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        overflow: "hidden",
        position: "relative",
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
      onFocus={(e) => (e.target.style.outline = "none")}
      onMouseDown={(e) => e.preventDefault()}
    >
      {/* 제목 - 왼쪽 위 */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          left: "16px",
          fontSize: "18px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: 600,
          color: "#333333",
          zIndex: 10,
          outline: "none",
          userSelect: "none",
        }}
      >
        주간 전력 사용량
      </div>

      {/* 범례 - 오른쪽 위 */}
      <div
        style={{
          position: "absolute",
          top: "16px",
          right: "16px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: "12px",
            height: "12px",
            borderRadius: "50%",
            backgroundColor: chartColor,
          }}
        />
        <span
          style={{
            fontSize: "14px",
            color: "#6b7280",
            fontWeight: "500",
          }}
        >
          전력 사용량
        </span>
      </div>

      {/* 차트 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "4px",
          position: "relative",
          flex: 1,
          minHeight: "200px",
          overflow: "hidden",
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{
              top: 50,
              right: 20,
              left: 5,
              bottom: 20,
            }}
            tabIndex={-1}
            style={{ outline: "none" }}
          >
            {/* 격자 - 가로선만 */}
            <CartesianGrid
              strokeDasharray="2 2"
              stroke="#e5e7eb"
              strokeOpacity={0.9}
              vertical={false}
              horizontal={true}
            />

            {/* X축 - 요일 표시 */}
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 14,
                fill: "rgb(165, 165, 165)",
                fontWeight: "400",
              }}
              interval={0}
            />

            {/* Y축 - 숨김 처리 */}
            <YAxis domain={[yAxisMin, yAxisMax]} hide={true} />

            {/* 전력 사용량 영역 */}
            <Area
              type="monotone"
              dataKey="usage"
              stroke={chartColor}
              strokeWidth={3}
              fill="url(#applianceGradient)"
              connectNulls={false}
              dot={{
                fill: chartColor,
                strokeWidth: 2,
                stroke: "white",
                r: 4,
              }}
              activeDot={{
                r: 6,
                stroke: chartColor,
                strokeWidth: 2,
                fill: "white",
              }}
            />

            {/* 그라데이션 정의 */}
            <defs>
              <linearGradient
                id="applianceGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={chartColor} stopOpacity={0.75} />
                <stop offset="100%" stopColor={chartColor} stopOpacity={0.05} />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
