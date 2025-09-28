import ChartTotal from "../../components/molecules/ChartTotal";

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
        overflow: "hidden",
      }}
    >
      <ChartTotal chartData={chartData} deviceName={selectedDeviceName} />
    </div>
  );
}
