import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { individualApplianceUsageData } from "../../../shared/data/mockData";

export default function AppliancesChart() {
  // 고정된 에어컨 데이터 사용
  const chartData = individualApplianceUsageData.airConditioner;
  const chartColor = "#8B5FE8";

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
          flex: 1,
          minHeight: "200px",
          overflow: "hidden"
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{
              top: 10,
              right: 10,
              left: 10,
              bottom: 10,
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

            {/* 전력 사용량 영역 */}
            <Area
              type="monotone"
              dataKey="usage"
              stroke={chartColor}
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
                <stop offset="0%" stopColor={chartColor} stopOpacity={0.6} />
                <stop offset="100%" stopColor={chartColor} stopOpacity={0.05} />
              </linearGradient>
            </defs>
          </AreaChart>
        </ResponsiveContainer>
      </div>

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
    </div>
  );
}