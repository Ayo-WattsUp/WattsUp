import { useMemo } from "react";
import { getMonthlyDays } from "../../../../shared/utils/patternUtils";
import { useAppliances } from "../../../appliances/application/hooks/useAppliances";
import { usePowerDeltas } from "../../../home/application/hooks/usePowerDeltas";
import { useOperations } from "../../../home/application/hooks/useOperations";
import { useForecast } from "../../../home/application/hooks/useForecast";

interface UseConsumptionDataFetcherParams {
  houseId?: string;
}

export function useConsumptionDataFetcher(
  params: UseConsumptionDataFetcherParams = {}
) {
  const { houseId = "H019" } = params;

  // Appliances
  const {
    appliances,
    loading: appliancesLoading,
    fetchAppliances,
  } = useAppliances();

  // Requests
  const powerDeltasRequest = useMemo(() => ({ days: 10 }), []);
  const monthlyPowerDeltasRequest = useMemo(() => {
    const days = getMonthlyDays();
    return { days };
  }, []);
  const operationsRequest = useMemo(() => ({ days: 10 }), []);

  // PowerDeltas - weekly (8~10 days)
  const {
    weeklyAnalysis,
    isLoading: powerDeltasLoading,
    error: powerDeltasError,
    calculateDevicePeakDay,
    generateDeviceChartData,
  } = usePowerDeltas(powerDeltasRequest);

  // PowerDeltas - monthly
  const { data: monthlyPowerDeltasData, isLoading: monthlyPowerDeltasLoading } =
    usePowerDeltas(monthlyPowerDeltasRequest);

  // Forecast
  const { data: forecastData, isLoading: forecastLoading } =
    useForecast(houseId);

  // Operations
  const {
    data: operationsData,
    houseWeeklyUsage,
    deviceWeeklyUsage,
    availableDevices,
    isLoading: operationsLoading,
    analyzeDevice,
  } = useOperations(operationsRequest);

  return {
    // raw resources
    appliances,
    appliancesLoading,
    fetchAppliances,
    weeklyAnalysis,
    powerDeltasLoading,
    powerDeltasError,
    calculateDevicePeakDay,
    generateDeviceChartData,
    monthlyPowerDeltasData,
    monthlyPowerDeltasLoading,
    forecastData,
    forecastLoading,
    operationsData,
    houseWeeklyUsage,
    deviceWeeklyUsage,
    availableDevices,
    operationsLoading,
    analyzeDevice,
  };
}

export type UseConsumptionDataFetcherReturn = ReturnType<
  typeof useConsumptionDataFetcher
>;
