import { useEffect, useMemo } from "react";

type ViewMode = "left" | "right";

interface ApplianceSummary {
  deviceId: number;
  category: string;
  deviceName?: string;
}

interface ApiDeviceSummary {
  deviceId: string;
  name?: string;
  category?: string;
}

interface DeviceWeeklyUsageSummary {
  deviceId: string;
}

interface UseDeviceSelectionManagerParams {
  selectedDeviceId: number | null;
  appliances: ApplianceSummary[];
  availableDevices: ApiDeviceSummary[];
  getApiDeviceByCategory: (
    category: string,
    availableDevices: ApiDeviceSummary[]
  ) => ApiDeviceSummary | undefined;
  deviceWeeklyUsage?: DeviceWeeklyUsageSummary;
  analyzeDevice: (deviceId: string) => void;
  viewMode: ViewMode;
}

export function useDeviceSelectionManager(
  params: UseDeviceSelectionManagerParams
) {
  const {
    selectedDeviceId,
    appliances,
    availableDevices,
    getApiDeviceByCategory,
    deviceWeeklyUsage,
    analyzeDevice,
    viewMode,
  } = params;

  const selectedDevice = useMemo(
    () => appliances.find((d) => d.deviceId === selectedDeviceId) || null,
    [appliances, selectedDeviceId]
  );

  const matchedApiDevice = useMemo(() => {
    if (!selectedDevice || availableDevices.length === 0) return undefined;
    return getApiDeviceByCategory(selectedDevice.category, availableDevices);
  }, [selectedDevice, availableDevices, getApiDeviceByCategory]);

  // 선택된 기기 변경 시 분석 실행 (중복 방지 가드 포함)
  useEffect(() => {
    if (!selectedDeviceId) return;
    if (!selectedDevice) return;
    if (!matchedApiDevice) return;
    if (availableDevices.length === 0 || appliances.length === 0) return;

    if (
      deviceWeeklyUsage &&
      deviceWeeklyUsage.deviceId === matchedApiDevice.deviceId
    ) {
      return; // 이미 최신 데이터 존재
    }

    analyzeDevice(matchedApiDevice.deviceId);
  }, [
    selectedDeviceId,
    selectedDevice,
    matchedApiDevice?.deviceId,
    availableDevices.length,
    appliances.length,
    deviceWeeklyUsage?.deviceId,
    analyzeDevice,
  ]);

  // 기기별 탭 전환 시 강제 분석 실행
  useEffect(() => {
    if (viewMode !== "right") return;
    if (!selectedDevice || !matchedApiDevice) return;
    if (availableDevices.length === 0 || appliances.length === 0) return;

    analyzeDevice(matchedApiDevice.deviceId);
  }, [
    viewMode,
    selectedDevice,
    matchedApiDevice?.deviceId,
    availableDevices.length,
    appliances.length,
    analyzeDevice,
  ]);

  return { selectedDevice, matchedApiDevice };
}

export type UseDeviceSelectionManagerReturn = ReturnType<
  typeof useDeviceSelectionManager
>;
