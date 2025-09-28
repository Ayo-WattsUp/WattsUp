import { useState, useEffect, useCallback } from "react";
import { powerDeltasApi } from "../../infrastructure/api/powerDeltasApi";
import type { PowerDeltaData, PowerDeltasRequest, WeeklyAnalysis } from "../../domain/PowerDeltas";
import { PowerDeltasAnalyzer } from "../services/PowerDeltasAnalyzer";
import { useUserStore } from "../../../../presentation/stores/userStore";
import { powerDeltasMockData } from "../../infrastructure/mockData/powerDeltasMockData";

export interface UsePowerDeltasResult {
  data: PowerDeltaData[];
  weeklyAnalysis: WeeklyAnalysis | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  calculateDevicePeakDay: (deviceId: string) => { day: string; usage: number };
  generateDeviceChartData: (deviceId: string) => { chartData: { day: string; usage: number }[]; dateRange: string };
}

export const usePowerDeltas = (request: PowerDeltasRequest): UsePowerDeltasResult => {
  const [data, setData] = useState<PowerDeltaData[]>([]);
  const [weeklyAnalysis, setWeeklyAnalysis] = useState<WeeklyAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useUserStore();

  const fetchPowerDeltas = async () => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('🔄 실제 PowerDeltas API 호출 시작');

      // 실제 API 호출
      const response = await powerDeltasApi.getPowerDeltas(request);
      console.log('✅ PowerDeltas API 응답:', response);

      if (response.success && response.data) {
        setData(response.data);

        // houseId H019의 데이터만 필터링해서 주간 분석 수행
        try {
          const analysis = PowerDeltasAnalyzer.analyzeWeeklyData(response.data, "H019");
          setWeeklyAnalysis(analysis);
          console.log('✅ 주간 분석 완료:', analysis);
        } catch (analysisError) {
          console.warn("주간 분석 실패:", analysisError);
          setWeeklyAnalysis(null);
        }
      } else {
        throw new Error(response.error?.message || "API 응답 오류");
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
      setError(errorMessage);
      console.error("Power deltas fetch error:", err);

      // API 실패 시 목업 데이터 폴백
      console.log('⚠️ API 실패, 목업 데이터 사용');
      setData(powerDeltasMockData.data);
      try {
        const analysis = PowerDeltasAnalyzer.analyzeWeeklyData(powerDeltasMockData.data, "H019");
        setWeeklyAnalysis(analysis);
      } catch (analysisError) {
        console.warn("목업 데이터 분석 실패:", analysisError);
        setWeeklyAnalysis(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const calculateDevicePeakDay = useCallback((deviceId: string) => {
    if (!data || data.length === 0) {
      return { day: "월", usage: 0 };
    }

    return PowerDeltasAnalyzer.findDevicePeakDay(data, deviceId, "H019");
  }, [data]);

  const generateDeviceChartData = useCallback((deviceId: string) => {
    if (!data || data.length === 0) {
      return { chartData: [], dateRange: "" };
    }

    return PowerDeltasAnalyzer.generateDeviceChartData(data, deviceId, "H019");
  }, [data]);

  useEffect(() => {
    fetchPowerDeltas();
  }, [request.days]);

  return {
    data,
    weeklyAnalysis,
    isLoading,
    error,
    refetch: fetchPowerDeltas,
    calculateDevicePeakDay,
    generateDeviceChartData,
  };
};