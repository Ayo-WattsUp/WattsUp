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
  data = [], // 기본값 추가
  maxUsage,
  monthName,
  today,
  subtitle,
}: Omit<HourlyChartProps, "unit">) {
  // 색상 변수 정의
  const ACTUAL_USAGE_COLOR = "rgb(59, 166, 237)"; // 실제 사용량 색상
  const PREDICTED_USAGE_COLOR = "rgb(245, 148, 11)"; // 예측 사용량 색상

  // data가 없거나 빈 배열인 경우 처리
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          width: "100%",
          height: "300px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f8f9fa",
          borderRadius: "8px",
          color: "#6c757d",
          fontSize: "16px",
          fontFamily: "Paperlogy-4Regular",
        }}
      >
        차트 데이터를 로딩 중입니다...
      </div>
    );
  }

  // Y축 최대값을 100 단위로 설정
  const yAxisMax = Math.ceil(maxUsage / 100) * 100; // 100 단위로 올림

  // X축 도메인은 항상 30일까지만 (월별 분석이므로)
  const xAxisMax = 30;

  // 디버깅을 위한 로그
  console.log("HourlyChart data:", data);
  console.log("Today:", today);
  console.log(
    "Data with predicted values:",
    data.filter((item) => item.predictedUsage !== null)
  );

  // 차트 데이터 처리: 실제 사용량과 예측 사용량을 모두 포함
  const chartData = data.map((item) => {
    // 오늘 이전: 실제 데이터만
    if (item.day < today) {
      return {
        ...item,
        actualUsage: item.actualUsage,
        predictedUsage: null,
      };
    }
    // 오늘: 실제 데이터와 예측 데이터 연결점
    else if (item.day === today) {
      return {
        ...item,
        actualUsage: item.actualUsage,
        predictedUsage: item.actualUsage, // 연결을 위해 실제값을 예측값으로도 설정
      };
    }
    // 오늘 이후: 예측 데이터만
    else {
      return {
        ...item,
        actualUsage: null,
        predictedUsage: item.predictedUsage,
      };
    }
  });

  console.log("Processed chart data:", chartData);

  return (
    <div
      style={{
        width: "100%",
        height: "300px",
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
      {/* 차트 제목 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "20px",
          padding: "5px",
        }}
      >
        <div style={{ padding: "5px" }}>
          <h3
            style={{
              fontSize: "20px",
              fontWeight: "600",
              color: "#1f2937",
              margin: 0,
              fontFamily: "Paperlogy-6SemiBold",
            }}
          >
            {monthName} 전력 사용량
          </h3>
          {subtitle && (
            <p
              style={{
                fontSize: "14px",
                color: "#6b7280",
                margin: "4px 0 0 0",
                fontFamily: "Paperlogy-4Regular",
              }}
            >
              {subtitle}
            </p>
          )}
        </div>

        {/* 범례 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            padding: "5px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                backgroundColor: ACTUAL_USAGE_COLOR,
                borderRadius: "50px",
              }}
            />
            <span
              style={{
                fontSize: "12px",
                color: "#6b7280",
                fontFamily: "Paperlogy-4Regular",
              }}
            >
              실제 사용량
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                backgroundColor: PREDICTED_USAGE_COLOR,
                borderRadius: "50px",
              }}
            />
            <span
              style={{
                fontSize: "12px",
                color: "#6b7280",
                fontFamily: "Paperlogy-4Regular",
              }}
            >
              예측 사용량
            </span>
          </div>
        </div>
      </div>

      {/* 차트 영역 - Y축 제거로 인한 가운데 정렬 */}
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart
          data={chartData}
          margin={{ top: 20, right: 40, left: 40, bottom: 70 }}
        >
          <defs>
            {/* 실제 사용량 그라데이션 */}
            <linearGradient id="actualUsage" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={ACTUAL_USAGE_COLOR}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={ACTUAL_USAGE_COLOR}
                stopOpacity={0.05}
              />
            </linearGradient>
            {/* 예측 사용량 그라데이션 */}
            <linearGradient id="predictedUsage" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={PREDICTED_USAGE_COLOR}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={PREDICTED_USAGE_COLOR}
                stopOpacity={0.05}
              />
            </linearGradient>
          </defs>

          {/* 격자 */}
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e5e7eb"
            horizontal={true}
            vertical={false}
          />

          {/* X축 */}
          <XAxis
            dataKey="day"
            type="number"
            scale="linear"
            domain={[1, xAxisMax]}
            tick={{
              fontSize: 12,
              fill: "#6b7280",
              fontFamily: "Paperlogy-4Regular",
            }}
            axisLine={{ stroke: "#d1d5db" }}
            tickLine={{ stroke: "#d1d5db" }}
          />

          {/* Y축 - 완전히 숨김 */}
          <YAxis
            domain={[0, yAxisMax]}
            tick={false}
            axisLine={false}
            tickLine={false}
            width={0}
          />

          {/* 오늘 기준선 */}
          <ReferenceLine
            x={today}
            stroke="#ef4444"
            strokeWidth={2}
            strokeDasharray="4 4"
            label={{
              value: "오늘",
              position: "top",
              style: {
                fontSize: "12px",
                fill: "#ef4444",
                fontFamily: "Paperlogy-4Regular",
              },
            }}
          />

          {/* 실제 사용량 영역 */}
          <Area
            type="monotone"
            dataKey="actualUsage"
            stroke={ACTUAL_USAGE_COLOR}
            strokeWidth={2}
            fill="url(#actualUsage)"
            connectNulls={false}
            dot={false}
            activeDot={false}
          />

          {/* 예측 사용량 영역 */}
          <Area
            type="monotone"
            dataKey="predictedUsage"
            stroke={PREDICTED_USAGE_COLOR}
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="url(#predictedUsage)"
            connectNulls={false}
            dot={false}
            activeDot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
