import ChartWeeklyPower from "../molecules/ChartWeeklyPower";

interface DeviceChartTotalBlockProps {
  selectedDeviceName: string;
  chartData: any[];
}

export default function DeviceChartTotalBlock({
  selectedDeviceName,
  chartData,
}: DeviceChartTotalBlockProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0,0,0,.05)",
        overflow: "hidden",
      }}
    >
      <ChartWeeklyPower chartData={chartData} deviceName={selectedDeviceName} />
    </div>
  );
}
