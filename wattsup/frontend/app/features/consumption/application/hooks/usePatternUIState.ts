import { useEffect, useState } from "react";

type ViewMode = "left" | "right";

interface UsePatternUIStateParams {
  appliancesCount: number;
  appliances: Array<{ deviceId: number; category: string; name?: string }>;
}

interface UsePatternUIStateReturn {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  selectedDeviceId: number | null;
  setSelectedDeviceId: (id: number | null) => void;
}

export function usePatternUIState(
  params: UsePatternUIStateParams
): UsePatternUIStateReturn {
  const { appliancesCount, appliances } = params;

  const [viewMode, setViewMode] = useState<ViewMode>("left");
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);

  // 새로고침/마운트 시 항상 기간별 탭으로 초기화
  useEffect(() => {
    setViewMode("left");
  }, []);

  // 에어컨 우선 선택 로직(없으면 첫 기기)
  useEffect(() => {
    if (appliancesCount > 0 && !selectedDeviceId) {
      const airConditioner = appliances.find(
        (device) =>
          device.category.toLowerCase().includes("airconditioner") ||
          device.category.toLowerCase().includes("air_conditioner") ||
          device.category.toLowerCase().includes("에어컨")
      );
      const deviceToSelect = airConditioner || appliances[0];
      setSelectedDeviceId(deviceToSelect.deviceId);
    }
  }, [appliancesCount, appliances, selectedDeviceId]);

  return {
    viewMode,
    setViewMode,
    selectedDeviceId,
    setSelectedDeviceId,
  };
}

export type UsePatternUIStateReturn = ReturnType<typeof usePatternUIState>;
