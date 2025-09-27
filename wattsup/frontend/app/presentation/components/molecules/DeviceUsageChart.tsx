import { useState, useEffect, useCallback, useMemo } from "react";
import DonutChart from "../atoms/DonutChart";
import DeviceLegend from "../atoms/DeviceLegend";
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";
import { usePowerDeltas } from "../../../features/home/application/hooks/usePowerDeltas";
import type { PowerDeltaData } from "../../../features/home/domain/PowerDeltas";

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

  // 현재 월 1일부터 오늘까지의 일수 계산 → 월간 PowerDeltas 조회용
  const monthlyPowerDeltasRequest = useMemo(() => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const firstDayOfMonth = new Date(
      koreaToday.getFullYear(),
      koreaToday.getMonth(),
      1
    );

    const diffTime = koreaToday.getTime() - firstDayOfMonth.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // 시작일 포함
    return { days: Math.max(diffDays, 1) };
  }, []);

  // 월간 전력 변화량 데이터 조회 (H019만 온다고 가정)
  const { data: powerDeltasData } = usePowerDeltas(monthlyPowerDeltasRequest);

  // 기기별 색상 매핑 함수 (순서대로)
  function getDeviceColor(deviceName: string): string {
    const colorMap: { [key: string]: string } = {
      에어컨: "rgb(9, 124, 255)",
      TV: "rgb(68, 186, 255)",
      세탁기: "rgb(30, 234, 193)",
      건조기: "rgb(210, 239, 255)",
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

  // deviceId → 기기명 매핑 (요구 사양 고정 매핑)
  function getDeviceNameFromDeviceId(deviceId: string): string {
    const map: Record<string, string> = {
      ch02: "TV",
      ch06: "세탁기",
      ch11: "건조기",
      ch13: "에어컨",
    };
    return map[deviceId] || deviceId;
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

    // 월간 PowerDeltas 기반 실제 누적 계산 (H019만 온다고 전제)
    if (powerDeltasData && powerDeltasData.length > 0) {
      const deviceUsageMap: Record<string, number> = {
        TV: 0,
        세탁기: 0,
        건조기: 0,
        에어컨: 0,
      };

      const targetHouseId = "H019";
      const targetDeviceIds = ["ch02", "ch06", "ch11", "ch13"];

      powerDeltasData.forEach((day: PowerDeltaData) => {
        const house = day.houses?.find((h) => h.houseId === targetHouseId);
        if (!house) return;

        house.appliances.forEach((appliance) => {
          if (!targetDeviceIds.includes(appliance.deviceId)) return;

          // 증감량 합의 절댓값을 합산, Wh → kWh
          const dailyKwh =
            appliance.power_delta.reduce((sum, v) => sum + Math.abs(v), 0) /
            1000;
          const name = getDeviceNameFromDeviceId(appliance.deviceId);
          deviceUsageMap[name] += dailyKwh;
        });
      });

      const userDeviceNames =
        appliances?.map((d) => getDeviceNameFromCategory(d.category)) || [];

      return defaultDevices.map((d) => ({
        ...d,
        usage: Math.round(deviceUsageMap[d.device] || 0),
        color: userDeviceNames.includes(d.device)
          ? getDeviceColor(d.device)
          : "#CCCCCC",
      }));
    }

    // API에서 가져온 사용자 기기 목록이 있으면 해당 기기만 색상 표시
    if (appliances && appliances.length > 0) {
      const userDeviceNames = appliances.map((device) =>
        getDeviceNameFromCategory(device.category)
      );

      // 고유한 카테고리 개수 계산
      const uniqueCategories = [
        ...new Set(appliances.map((device) => device.category)),
      ];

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
  }, [appliances, userDevices, applianceUsage, powerDeltasData]);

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
          centerText={Math.round(
            deviceUsageData.reduce((s, i) => s + i.usage, 0)
          ).toString()}
          centerUnit="kWh"
        />
      </div>
      <div>
        <DeviceLegend items={deviceUsageData} />
      </div>
    </div>
  );
}
