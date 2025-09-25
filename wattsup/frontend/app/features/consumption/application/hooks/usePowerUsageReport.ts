import { useState, useEffect } from "react";
import { consumptionApi } from "../../infrastructure/api/consumptionApi";
import type { PowerUsageReportResponse } from "../../infrastructure/api/consumptionApi";

export const usePowerUsageReport = (days: number) => {
  const [data, setData] = useState<PowerUsageReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPowerUsageReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await consumptionApi.getPowerUsageReport(days);
      setData(response);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "전력 사용량 조회에 실패했습니다."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (days > 0) {
      fetchPowerUsageReport();
    }
  }, [days]);

  return {
    data,
    loading,
    error,
    refetch: fetchPowerUsageReport,
  };
};
