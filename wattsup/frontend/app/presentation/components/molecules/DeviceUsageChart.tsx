import { useState, useEffect, useCallback } from "react";
import DonutChart from "../atoms/DonutChart";
import DeviceLegend from "../atoms/DeviceLegend";
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";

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
  // API에서 사용자 기기 목록 가져오기
  const { appliances, loading: appliancesLoading } = useAppliances();
  const [deviceUsageData, setDeviceUsageData] = useState<DeviceUsageData[]>([]);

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
  const generateDeviceUsageData = useCallback((): DeviceUsageData[] => {
    // 기본 기기 목록 (순서: 에어컨, TV, 세탁기, 건조기)
    const defaultDevices = [
      { device: "에어컨", usage: 0, color: "#CCCCCC" },
      { device: "TV", usage: 0, color: "#CCCCCC" },
      { device: "세탁기", usage: 0, color: "#CCCCCC" },
      { device: "건조기", usage: 0, color: "#CCCCCC" },
    ];

    // API에서 가져온 사용자 기기 목록이 있으면 해당 기기만 색상 표시
    if (appliances && appliances.length > 0) {
      console.log("🔍 API 응답 appliances:", appliances);
      console.log("🔍 appliances.length:", appliances.length);
      const userDeviceNames = appliances.map((device) => {
        const mappedName = getDeviceNameFromCategory(device.category);
        console.log(
          `🔍 category: ${device.category} → mappedName: ${mappedName}`
        );
        return mappedName;
      });
      console.log("🔍 userDeviceNames:", userDeviceNames);

      // 고유한 카테고리 개수 계산
      const uniqueCategories = [
        ...new Set(appliances.map((device) => device.category)),
      ];
      console.log("🔍 uniqueCategories:", uniqueCategories);
      console.log("🔍 uniqueCategories.length:", uniqueCategories.length);

      // 카테고리 개수에 따른 usage 계산
      const getUsageForDevice = (isUserDevice: boolean) => {
        if (uniqueCategories.length === 1) {
          // 카테고리 1개만 있을 때: 해당 기기는 100%, 나머지는 0
          return isUserDevice ? 100 : 0;
        } else {
          // 카테고리 2개 이상일 때: 각 기기 25%씩 (목업 데이터)
          return isUserDevice ? 25 : 0;
        }
      };

      const result = defaultDevices.map((defaultDevice) => {
        const isUserDevice = userDeviceNames.includes(defaultDevice.device);
        const deviceData = {
          ...defaultDevice,
          color: isUserDevice
            ? getDeviceColor(defaultDevice.device)
            : "#CCCCCC",
          usage: getUsageForDevice(isUserDevice),
        };
        console.log(
          `🔍 ${defaultDevice.device}: isUserDevice=${isUserDevice}, usage=${deviceData.usage}, color=${deviceData.color}`
        );
        return deviceData;
      });
      console.log("🔍 최종 결과:", result);
      return result;
    }

    // API 응답이 있지만 4개 기기가 모두 없는 경우
    if (appliances && appliances.length === 0) {
      // 에어컨만 100% 회색으로 표시 (360도 전체)
      return [
        { device: "에어컨", usage: 100, color: "#CCCCCC" },
        { device: "TV", usage: 0, color: "#CCCCCC" },
        { device: "세탁기", usage: 0, color: "#CCCCCC" },
        { device: "건조기", usage: 0, color: "#CCCCCC" },
      ];
    }

    // 기존 userDevices prop이 있으면 사용 (하위 호환성)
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

    // API 응답이 있지만 4개 기기가 모두 없는 경우
    if (appliances && appliances.length === 0) {
      // 모든 기기를 회색으로 25%씩 표시 (360도 전체)
      return defaultDevices.map((defaultDevice) => ({
        ...defaultDevice,
        color: "#CCCCCC",
        usage: 25, // 모든 기기 25%씩
      }));
    }

    // API 데이터가 있으면 사용, 없으면 기본 데이터 사용
    if (applianceUsage?.appliances) {
      return applianceUsage.appliances.map((appliance) => ({
        device: appliance.name,
        usage: appliance.usage,
        color: getDeviceColor(appliance.name),
      }));
    }

    // 사용자가 4개 기기를 모두 보유하지 않은 경우 모든 기기를 회색으로 표시
    return defaultDevices;
  }, [appliances, userDevices, applianceUsage]);

  // 기기 데이터가 변경될 때마다 차트 데이터 업데이트
  useEffect(() => {
    const newData = generateDeviceUsageData();
    setDeviceUsageData(newData);
  }, [generateDeviceUsageData]);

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
