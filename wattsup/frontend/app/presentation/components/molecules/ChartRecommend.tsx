import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { TrendingUp } from "lucide-react";

export default function ChartRecommenc() {
  // 제공된 TV 사용 패턴 데이터
  const patternData = {
    device_id: "ch02",
    name: "tv",
    last_observed_day: "2025-09-29",
    start_date: "2025-09-30",
    end_date: "2025-10-29",
    days: {
      "2025-09-30": 0,
      "2025-10-01": 0,
      "2025-10-02": 376.01144454445824,
      "2025-10-03": 0,
      "2025-10-04": 0,
      "2025-10-05": 0,
      "2025-10-06": 0,
      "2025-10-07": 0,
      "2025-10-08": 0,
      "2025-10-09": 288.5746516166939,
      "2025-10-10": 0,
      "2025-10-11": 0,
      "2025-10-12": 0,
      "2025-10-13": 0,
      "2025-10-14": 0,
      "2025-10-15": 0,
      "2025-10-16": 398.18656625098123,
      "2025-10-17": 0,
      "2025-10-18": 0,
      "2025-10-19": 0,
      "2025-10-20": 0,
      "2025-10-21": 0,
      "2025-10-22": 0,
      "2025-10-23": 327.96526755758055,
      "2025-10-24": 0,
      "2025-10-25": 0,
      "2025-10-26": 0,
      "2025-10-27": 0,
      "2025-10-28": 0,
      "2025-10-29": 0,
    },
  };

  // 차트 데이터 변환 및 보간값 추가 (자연스러운 곡선을 위해)
  const rawData = Object.entries(patternData.days).map(([date, usage]) => {
    const dateObj = new Date(date);
    const month = dateObj.getMonth() + 1;
    const day = dateObj.getDate();
    return {
      day: `${month}/${day}`,
      usage: Math.round(usage * 100) / 100,
      date: date,
      timestamp: dateObj.getTime(),
    };
  });

  // 값이 있는 데이터들끼리만 연결하는 부드러운 곡선 생성
  const chartData = [];

  // 먼저 값이 있는 데이터들만 필터링
  const dataWithValues = rawData.filter((d) => d.usage > 0);

  for (let i = 0; i < dataWithValues.length - 1; i++) {
    const current = dataWithValues[i];
    const next = dataWithValues[i + 1];

    // 현재 데이터 포인트 추가
    chartData.push(current);

    // 두 값이 있는 포인트 사이에만 보간값 추가
    const steps = 8;
    for (let step = 1; step < steps; step++) {
      const ratio = step / steps;
      const interpolatedTimestamp =
        current.timestamp + (next.timestamp - current.timestamp) * ratio;
      const interpolatedDate = new Date(interpolatedTimestamp);
      const month = interpolatedDate.getMonth() + 1;
      const day = interpolatedDate.getDate();

      // 두 사용량 사이의 부드러운 보간 (S-curve 스타일)
      const t = ratio;
      const smoothT = t * t * (3 - 2 * t); // smoothstep 함수
      const interpolatedUsage =
        current.usage * (1 - smoothT) + next.usage * smoothT;

      chartData.push({
        day: `${month}/${day}`,
        usage: Math.round(interpolatedUsage * 100) / 100,
        date: interpolatedDate.toISOString().split("T")[0],
        timestamp: interpolatedTimestamp,
      });
    }
  }

  // 마지막 데이터 포인트 추가
  chartData.push(dataWithValues[dataWithValues.length - 1]);

  // 날짜순으로 정렬
  chartData.sort((a, b) => a.timestamp - b.timestamp);

  const chartColor = "#8B5FE8";
  const maxUsage = Math.max(...chartData.map((d) => d.usage));

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "16px",
        padding: "20px",
        height: "350px",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        overflow: "hidden",
        marginTop: "20px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
      }}
    >
      {/* 타이틀 */}
      <div
        style={{
          fontSize: "18px",
          fontWeight: "600",
          color: "#1F2937",
          marginBottom: "16px",
          fontFamily: "Paperlogy-5Medium",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <TrendingUp size={20} color="#8B5FE8" />
        소비자 패턴 기반 예측 사용 패턴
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
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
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

            {/* X축 - 날짜 표시 제거 */}
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={false}
              interval="preserveStartEnd"
            />

            {/* Y축 - 사용량 표시 제거하고 시작점 아예 확 올리기 */}
            <YAxis
              domain={[maxUsage * 0.6, maxUsage * 1.1]}
              axisLine={false}
              tickLine={false}
              tick={false}
            />

            {/* 전력 사용량 영역 */}
            <Area
              type="basis"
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
          marginTop: "12px",
          fontSize: "14px",
          color: "#6B7280",
          fontFamily: "Paperlogy-4Regular",
        }}
      >
        <div
          style={{
            width: "12px",
            height: "12px",
            backgroundColor: chartColor,
            borderRadius: "2px",
            marginRight: "8px",
          }}
        />
        예상 전력 사용량 (W)
      </div>
    </div>
  );
}
