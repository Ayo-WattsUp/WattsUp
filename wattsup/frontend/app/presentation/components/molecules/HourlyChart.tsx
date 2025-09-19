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
}

export default function HourlyChart({
  data,
  maxUsage,
  monthName,
  today,
}: Omit<HourlyChartProps, "unit">) {
  // Y축 최대값을 100 단위로 설정
  const yAxisMax = Math.ceil(maxUsage / 100) * 100; // 100 단위로 올림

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
        overflow: "hidden"
      }}
    >
      {/* 제목만 간단히 */}
      <h2
        style={{
          fontSize: "16px",
          fontWeight: "700",
          color: "#333",
          margin: "0 0 8px 0",
          textAlign: "center",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          flexShrink: 0
        }}
      >
        {monthName} 달 분석
        <span
          style={{
            fontSize: "11px",
            fontWeight: "400",
            color: "#666",
            display: "block",
            marginTop: "2px",
          }}
        >
          (1일부터 당일 전날까지)
        </span>
      </h2>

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
          overflow: "hidden"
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
              domain={[1, 30]}
              ticks={[1, 5, 10, 15, 20, 25, 30]}
              tickFormatter={(value) => `${value}일`}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />

            {/* Y축 - 사용량 100 단위로 표시 */}
            <YAxis
              domain={[0, yAxisMax]}
              ticks={Array.from(
                { length: Math.floor(yAxisMax / 100) + 1 },
                (_, i) => i * 100
              )}
              tickFormatter={(value) => value.toString()}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />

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
    </div>
  );
}
