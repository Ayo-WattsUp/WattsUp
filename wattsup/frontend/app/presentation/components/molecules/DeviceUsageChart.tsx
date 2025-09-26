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
  userDevices?: Array<{
    stDeviceId: string;
    deviceName: string;
    category: string;
  }>;
}

export default function DeviceUsageChart({
  applianceUsage,
  userDevices,
}: DeviceUsageChartProps) {
  // 기기별 색상 매핑 함수 (순서대로)
  function getDeviceColor(deviceName: string): string {
    const colorMap: { [key: string]: string } = {
      에어컨: "#1A7CFF", // 첫 번째
      TV: "#6AC3F5", // 두 번째
      세탁기: "#50EAB7", // 세 번째
      건조기: "#FBFBFB", // 네 번째
    };
    return colorMap[deviceName] || "#CCCCCC";
  }

  // 카테고리별 기기명 매핑 함수
  function getDeviceNameFromCategory(category: string): string {
    const categoryMap: { [key: string]: string } = {
      AirConditioner: "에어컨",
      Television: "TV",
      Washer: "세탁기",
      Dryer: "건조기",
    };
    return categoryMap[category] || category;
  }

  // 사용자 기기 목록을 기반으로 도넛 차트 데이터 생성
  const generateDeviceUsageData = (): DeviceUsageData[] => {
    // 기본 기기 목록 (순서: 에어컨, TV, 세탁기, 건조기)
    const defaultDevices = [
      { device: "에어컨", usage: 0, color: "#CCCCCC" },
      { device: "TV", usage: 0, color: "#CCCCCC" },
      { device: "세탁기", usage: 0, color: "#CCCCCC" },
      { device: "건조기", usage: 0, color: "#CCCCCC" },
    ];

    // 사용자가 보유한 기기가 있으면 해당 기기만 색상 표시
    if (userDevices && userDevices.length > 0) {
      const userDeviceNames = userDevices.map((device) =>
        getDeviceNameFromCategory(device.category)
      );

      return defaultDevices.map((defaultDevice) => {
        const isUserDevice = userDeviceNames.includes(defaultDevice.device);
        return {
          ...defaultDevice,
          color: isUserDevice
            ? getDeviceColor(defaultDevice.device)
            : "#CCCCCC",
          usage: isUserDevice ? 25 : 0, // 사용자 기기는 25%씩 표시
        };
      });
    }

    // API 데이터가 있으면 사용, 없으면 기본 데이터 사용
    if (applianceUsage?.appliances) {
      return applianceUsage.appliances.map((appliance) => ({
        device: appliance.name,
        usage: appliance.usage,
        color: getDeviceColor(appliance.name),
      }));
    }

    // Mock 데이터 (기본값) - 순서대로
    return [
      { device: "에어컨", usage: 45, color: "#1A7CFF" },
      { device: "TV", usage: 15, color: "#6AC3F5" },
      { device: "세탁기", usage: 20, color: "#50EAB7" },
      { device: "건조기", usage: 20, color: "#FBFBFB" },
    ];
  };

  const deviceUsageData = generateDeviceUsageData();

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
