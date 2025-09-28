import { useState, useEffect, useCallback } from "react";
import { operationsApi } from "../../infrastructure/api/operationsApi";
import type {
  OperationsData,
  OperationsRequest,
  HouseWeeklyUsage,
  DeviceWeeklyUsage,
} from "../../domain/Operations";
import { OperationsAnalyzer } from "../services/OperationsAnalyzer";
import { operationsMockData } from "../../infrastructure/mockData/operationsMockData";

export interface UseOperationsResult {
  data: OperationsData[];
  houseWeeklyUsage: HouseWeeklyUsage | null;
  deviceWeeklyUsage: DeviceWeeklyUsage | null;
  availableDevices: { deviceId: string; name: string }[]; // H019 집의 사용 가능한 기기 목록
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  analyzeDevice: (deviceId: string) => void;
}

export const useOperations = (
  request: OperationsRequest
): UseOperationsResult => {
  const [data, setData] = useState<OperationsData[]>([]);
  const [houseWeeklyUsage, setHouseWeeklyUsage] =
    useState<HouseWeeklyUsage | null>(null);
  const [deviceWeeklyUsage, setDeviceWeeklyUsage] =
    useState<DeviceWeeklyUsage | null>(null);
  const [availableDevices, setAvailableDevices] = useState<
    { deviceId: string; name: string }[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOperations = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      console.log("🔄 실제 Operations API 호출 시작");

      // 실제 API 호출
      const response = await operationsApi.getOperations(
        {
          days: request.days,
        },
        ""
      );
      console.log("✅ Operations API 응답:", response);

      if (response.success && response.data) {
        setData(response.data);

        // houseId H019의 기기 목록 추출
        const h019House = response.data[0]?.houses.find(
          (house) => house.houseId === "H019"
        );
        if (h019House) {
          const devices = h019House.appliances.map((appliance) => ({
            deviceId: appliance.deviceId,
            name: appliance.name,
          }));
          setAvailableDevices(devices);
          console.log("✅ H019 집 기기 목록:", devices);
        }

        // houseId H019의 데이터만 필터링해서 전체 집 주간 분석 수행
        try {
          const houseAnalysis = OperationsAnalyzer.calculateHouseWeeklyUsage(
            response.data,
            "H019"
          );
          setHouseWeeklyUsage(houseAnalysis);
          console.log("✅ 집 주간 분석 완료:", houseAnalysis);
        } catch (analysisError) {
          console.warn("집 주간 분석 실패:", analysisError);
          setHouseWeeklyUsage(null);
        }
      } else {
        throw new Error(response.error?.message || "API 응답 오류");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
      setError(errorMessage);
      console.error("Operations fetch error:", err);

      // API 실패 시 목업 데이터 폴백
      console.log("⚠️ API 실패, 목업 데이터 사용");
      setData(operationsMockData.data);

      // 목업 데이터에서 H019 집 기기 목록 추출
      const h019House = operationsMockData.data[0]?.houses.find(
        (house) => house.houseId === "H019"
      );
      if (h019House) {
        const devices = h019House.appliances.map((appliance) => ({
          deviceId: appliance.deviceId,
          name: appliance.name,
        }));
        setAvailableDevices(devices);
      }

      try {
        const houseAnalysis = OperationsAnalyzer.calculateHouseWeeklyUsage(
          operationsMockData.data,
          "H019"
        );
        setHouseWeeklyUsage(houseAnalysis);
      } catch (analysisError) {
        console.warn("목업 데이터 분석 실패:", analysisError);
        setHouseWeeklyUsage(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, [request.days, new Date().toDateString()]); // 날짜가 바뀔 때마다 새로 요청

  const analyzeDevice = useCallback(
    (deviceId: string) => {
      if (!data || data.length === 0) {
        console.warn("분석할 데이터가 없습니다.");
        return;
      }

      try {
        console.log(`🔄 기기 분석 시작: deviceId=${deviceId}, houseId=H019`);
        const deviceAnalysis = OperationsAnalyzer.calculateDeviceWeeklyUsage(
          data,
          deviceId,
          "H019"
        );
        setDeviceWeeklyUsage(deviceAnalysis);
        console.log("✅ 기기 분석 완료:", deviceAnalysis);
      } catch (analysisError) {
        console.warn("기기 주간 분석 실패:", analysisError);
        setDeviceWeeklyUsage(null);
      }
    },
    [data]
  ); // deviceWeeklyUsage 의존성 제거하여 무한 루프 방지

  useEffect(() => {
    fetchOperations();
  }, [request.days, new Date().toDateString()]); // 날짜가 바뀔 때마다 새로 요청

  return {
    data,
    houseWeeklyUsage,
    deviceWeeklyUsage,
    availableDevices,
    isLoading,
    error,
    refetch: fetchOperations,
    analyzeDevice,
  };
};
