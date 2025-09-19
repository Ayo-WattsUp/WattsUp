import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

// 기기별 주간 전력 사용량 Mock 데이터
const weeklyApplianceData = [
  { day: "월", usage: 70 },
  { day: "화", usage: 30 },
  { day: "수", usage: 50 },
  { day: "목", usage: 40 },
  { day: "금", usage: 80 },
  { day: "토", usage: 20 },
  { day: "일", usage: 40 },
];

export default function AppliancesChart() {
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
      {/* 차트 */}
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
            data={weeklyApplianceData}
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

            {/* X축 - 요일 표시 */}
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />

            {/* Y축 - 사용량 표시 */}
            <YAxis
              domain={[0, 100]}
              ticks={[0, 20, 40, 60, 80, 100]}
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: "#6b7280" }}
            />

            {/* 전력 사용량 영역 (보라색 그라데이션) */}
            <Area
              type="monotone"
              dataKey="usage"
              stroke="#8B5FE8"
              strokeWidth={2.5}
              fill="url(#applianceGradient)"
              connectNulls={false}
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
                <stop offset="0%" stopColor="#8B5FE8" stopOpacity={0.6} />
                <stop offset="100%" stopColor="#8B5FE8" stopOpacity={0.05} />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>

        {/* 범례 */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            marginTop: "16px",
            gap: "8px",
          }}
        >
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor: "#8B5FE8",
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
      </div>
    </div>
  );
}
