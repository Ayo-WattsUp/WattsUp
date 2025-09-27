import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from "recharts";

interface MonthlyData {
  day: number;
  date: string;
  actualUsage: number | null;
  predictedUsage: number | null;
  isToday: boolean;
}

interface HourlyChartProps {
  data: MonthlyData[];
  unit: string;
  maxUsage: number;
  monthName: string;
  today: number;
  subtitle?: string;
}

export default function HourlyChart({
  data,
  maxUsage,
  monthName,
  today,
  subtitle,
}: Omit<HourlyChartProps, "unit">) {
  // Y축 최대값을 100 단위로 설정
  const yAxisMax = Math.ceil(maxUsage / 100) * 100; // 100 단위로 올림

  // X축 도메인은 항상 30일까지만 (월별 분석이므로)
  const xAxisMax = 30;

  // 실제 사용량 데이터만 필터링
  const actualData = data.filter((item) => item.actualUsage !== null);

  // 예측 사용량 데이터 (오늘부터 시작)
  const predictedData = data.filter((item) => item.day >= today);
  // 오늘 데이터를 예측 데이터 시작점에 포함
  if (actualData.length > 0) {
    const todayData = actualData[actualData.length - 1];
    predictedData[0] = {
      ...predictedData[0],
      actualUsage: todayData.actualUsage,
    };
  }

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "16px",
        padding: "12px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        border: "1px solid #f0f0f0",
        height: "100%",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* 제목 */}
      <div style={{ flexShrink: 0 }}>
        <h2
          style={{
            fontSize: "20px",
            fontWeight: "700",
            color: "#333",
            margin: "0 0 12px 0",
            textAlign: "center",
            fontFamily: "Paperlogy-7Bold, sans-serif",
          }}
        >
          {monthName}
        </h2>
      </div>

      {/* 차트 - 흰색 배경 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "8px",
          padding: "4px",
          position: "relative",
          border: "1px solid #e5e7eb",
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            margin={{
              top: 5,
              right: 5,
              left: 5,
              bottom: 5,
            }}
          >
            {/* 격자 - 가로선만 */}
            <CartesianGrid
              strokeDasharray="2 2"
              stroke="#e5e7eb"
              strokeOpacity={0.6}
              vertical={false}
              horizontal={true}
            />

            {/* X축 - 날짜 표시 */}
            <XAxis
              dataKey="day"
              type="number"
              scale="linear"
              domain={[1, xAxisMax]}
              ticks={[1, 5, 10, 15, 20, 25, 30]}
              tickFormatter={(value) => `${value}일`}
              axisLine={false}
              tickLine={false}
              tick={{
                fontSize: 12,
                fill: "#6b7280",
                fontFamily: "Paperlogy-4Regular, sans-serif",
              }}
            />

            {/* Y축 - 숨김 처리 */}
            <YAxis domain={[0, yAxisMax]} hide={true} />

            {/* 실제 사용량 영역 (파란색 그라데이션) */}
            <Area
              data={actualData}
              type="monotone"
              dataKey="actualUsage"
              stroke="#3b82f6"
              strokeWidth={2.5}
              fill="url(#actualGradient)"
              connectNulls={false}
            />

            {/* 예측 사용량 영역 (민트색 그라데이션) */}
            <Area
              data={predictedData}
              type="monotone"
              dataKey="predictedUsage"
              stroke="#10b981"
              strokeWidth={2.5}
              strokeDasharray="6 6"
              fill="url(#predictedGradient)"
              connectNulls={false}
            />

            {/* 오늘 날짜 수직선 */}
            <ReferenceLine
              x={today}
              stroke="#6b7280"
              strokeWidth={2}
              strokeDasharray="4 4"
            />

            {/* 그라데이션 정의 */}
            <defs>
              <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#93c5fd" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient
                id="predictedGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#6ee7b7" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#6ee7b7" stopOpacity={0.05} />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* 범례 - 차트 하단 */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "20px",
          marginTop: "12px",
          fontSize: "11px",
          color: "#666",
          flexShrink: 0,
          fontFamily: "Paperlogy-4Regular, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "14px",
              height: "3px",
              backgroundColor: "#3b82f6",
              borderRadius: "1px",
            }}
          />
          <span>실제 누적 데이터</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <div
            style={{
              width: "14px",
              height: "3px",
              backgroundColor: "#10b981",
              borderRadius: "1px",
              borderStyle: "dashed",
              borderWidth: "1px",
              borderColor: "#10b981",
            }}
          />
          <span>예측 데이터</span>
        </div>
      </div>
    </div>
  );
}
