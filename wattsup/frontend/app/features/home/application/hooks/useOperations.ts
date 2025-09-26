import { useState, useEffect, useCallback } from "react";
import { operationsApi } from "../../infrastructure/api/operationsApi";
import type { OperationsData, OperationsRequest, HouseWeeklyUsage, DeviceWeeklyUsage } from "../../domain/Operations";
import { OperationsAnalyzer } from "../services/OperationsAnalyzer";
import { operationsMockData } from "../../infrastructure/mockData/operationsMockData";

export interface UseOperationsResult {
  data: OperationsData[];
  houseWeeklyUsage: HouseWeeklyUsage | null;
  deviceWeeklyUsage: DeviceWeeklyUsage | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  analyzeDevice: (deviceId: string) => void;
}

export const useOperations = (request: OperationsRequest): UseOperationsResult => {
  const [data, setData] = useState<OperationsData[]>([]);
  const [houseWeeklyUsage, setHouseWeeklyUsage] = useState<HouseWeeklyUsage | null>(null);
  const [deviceWeeklyUsage, setDeviceWeeklyUsage] = useState<DeviceWeeklyUsage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOperations = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // 목업 데이터 사용 (실제 API 대신)
      setData(operationsMockData.data);

      // 전체 집 주간 분석 수행
      try {
        const houseAnalysis = OperationsAnalyzer.calculateHouseWeeklyUsage(operationsMockData.data);
        setHouseWeeklyUsage(houseAnalysis);
      } catch (analysisError) {
        console.warn("집 주간 분석 실패:", analysisError);
        setHouseWeeklyUsage(null);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
      setError(errorMessage);
      console.error("Operations fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const analyzeDevice = useCallback((deviceId: string) => {
    if (!data || data.length === 0) {
      console.warn("분석할 데이터가 없습니다.");
      return;
    }

    try {
      const deviceAnalysis = OperationsAnalyzer.calculateDeviceWeeklyUsage(data, deviceId);
      setDeviceWeeklyUsage(deviceAnalysis);
    } catch (analysisError) {
      console.warn("기기 주간 분석 실패:", analysisError);
      setDeviceWeeklyUsage(null);
    }
  }, [data]);

  useEffect(() => {
    fetchOperations();
  }, [request.days, fetchOperations]);

  return {
    data,
    houseWeeklyUsage,
    deviceWeeklyUsage,
    isLoading,
    error,
    refetch: fetchOperations,
    analyzeDevice,
  };
};