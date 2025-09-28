interface DailyComparisonChartProps {
  currentMonth: number[];
  previousMonth: number[];
}

export default function DailyComparisonChart({
  currentMonth,
  previousMonth,
}: DailyComparisonChartProps) {
  const currentTotal = currentMonth.reduce((sum, value) => sum + value, 0);
  const previousTotal = previousMonth.reduce((sum, value) => sum + value, 0);
  const maxValue = Math.max(currentTotal, previousTotal);

  // 카드 내부 남은 공간에 맞게 높이 제한
  const maxBarHeight = 120;

  // 실제 비율에 맞되 아주 조금 격차를 키워서 시각화
  const minValue = Math.min(currentTotal, previousTotal);
  const baseHeight = minValue * 0.7; // 최소값의 70%를 기준점으로 설정

  const currentHeight =
    maxValue > 0
      ? ((currentTotal - baseHeight) / (maxValue - baseHeight)) * maxBarHeight
      : 5;
  const previousHeight =
    maxValue > 0
      ? ((previousTotal - baseHeight) / (maxValue - baseHeight)) * maxBarHeight
      : 5;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "20px",
      }}
    >
      {/* 막대 그래프 + 텍스트 영역 */}
      <div style={{ display: "flex", alignItems: "end", gap: "40px" }}>
        {/* 지난달 막대 + 텍스트 */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div
            style={{
              width: "80px",
              height: `${previousHeight}px`,
              backgroundColor: "rgb(9, 124, 255)",
              borderRadius: "4px",
              minHeight: "5px",
            }}
          />
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "white",
                marginBottom: "2px",
                fontFamily: "Paperlogy-3Light, sans-serif",
              }}
            >
              지난달
            </div>
            <div
              style={{
                fontSize: "14px",
                color: "white",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
              }}
            >
              {previousTotal.toLocaleString()}원
            </div>
          </div>
        </div>

        {/* 이번달 막대 + 텍스트 */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div
            style={{
              width: "80px",
              height: `${currentHeight}px`,
              backgroundColor: "rgb(30, 234, 193)",
              borderRadius: "4px",
              minHeight: "5px",
            }}
          />
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                fontSize: "12px",
                color: "white",
                marginBottom: "2px",
                fontFamily: "Paperlogy-3Light, sans-serif",
              }}
            >
              이번달
            </div>
            <div
              style={{
                fontSize: "14px",
                color: "white",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
              }}
            >
              {currentTotal.toLocaleString()}원
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
