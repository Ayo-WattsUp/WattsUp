import HourlyChart from "../../components/molecules/HourlyChart";

interface PeriodHourlyChartBlockProps {
  monthlyData: any[];
  maxUsage: number;
  currentMonthName: string;
  currentMonthInfo: { today: string | number };
  forecastLoading: boolean;
}

export default function PeriodHourlyChartBlock({
  monthlyData,
  maxUsage,
  currentMonthName,
  currentMonthInfo,
  forecastLoading,
}: PeriodHourlyChartBlockProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0,0,0,.05)",
        overflow: "hidden",
      }}
    >
      <HourlyChart
        data={monthlyData}
        maxUsage={maxUsage}
        monthName={currentMonthName}
        today={
          typeof currentMonthInfo.today === "string"
            ? parseInt(currentMonthInfo.today, 10)
            : currentMonthInfo.today
        }
      />
      {forecastLoading && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            backgroundColor: "rgba(255,255,255,0.9)",
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "12px",
            color: "#666",
            fontFamily: "Paperlogy-4Regular",
            zIndex: 10,
          }}
        >
          🔮 예측 데이터 로딩 중...
        </div>
      )}
    </div>
  );
}
