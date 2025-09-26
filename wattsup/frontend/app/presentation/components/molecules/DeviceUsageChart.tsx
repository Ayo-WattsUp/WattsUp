import DonutChart from "../atoms/DonutChart";
import DeviceLegend from "../atoms/DeviceLegend";

interface DeviceUsageData {
  device: string;
  usage: number;
  color: string;
}

interface DeviceUsageChartProps {
  applianceUsage?: {
    appliances: Array<{
      name: string;
      usage: number;
    }>;
  };
}

export default function DeviceUsageChart({
  applianceUsage,
}: DeviceUsageChartProps) {
  // 기기별 색상 매핑 함수
  function getDeviceColor(deviceName: string): string {
    const colorMap: { [key: string]: string } = {
      건조기: "#1A7CFF",
      에어컨: "#6AC3F5",
      세탁기: "#50EAB7",
      TV: "#FBFBFB",
      조명: "#8884D8",
      전자레인지: "#82CA9D",
    };
    return colorMap[deviceName] || "#CCCCCC";
  }

  // 기기별 사용량 데이터 (API 데이터 또는 Mock 데이터)
  const deviceUsageData: DeviceUsageData[] = applianceUsage?.appliances?.map(
    (appliance) => ({
      device: appliance.name,
      usage: appliance.usage,
      color: getDeviceColor(appliance.name),
    })
  ) || [
    { device: "건조기", usage: 30, color: "#1A7CFF" },
    { device: "에어컨", usage: 45, color: "#6AC3F5" },
    { device: "세탁기", usage: 20, color: "#50EAB7" },
    { device: "TV", usage: 15, color: "#FBFBFB" },
  ];

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: "10px",
        height: "210px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          flex: 1,
        }}
      >
        <DonutChart
          data={deviceUsageData}
          size={170}
          centerText="110"
          centerUnit="kWh"
        />
      </div>
      <div>
        <DeviceLegend items={deviceUsageData} />
      </div>
    </div>
  );
}
