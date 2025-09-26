import { useState, useEffect } from "react";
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
      // 목업 데이터 사용 (실제 API 대신) - 9월 1일~28일 (28일간)
      setData(powerDeltasMockData.data);

      // 주간 분석 수행
      try {
        const analysis = PowerDeltasAnalyzer.analyzeWeeklyData(powerDeltasMockData.data);
        setWeeklyAnalysis(analysis);
      } catch (analysisError) {
        console.warn("주간 분석 실패:", analysisError);
        setWeeklyAnalysis(null);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.";
      setError(errorMessage);
      console.error("Power deltas fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPowerDeltas();
  }, [request.days]);

  return {
    data,
    weeklyAnalysis,
    isLoading,
    error,
    refetch: fetchPowerDeltas,
  };
};