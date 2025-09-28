import { useMemo } from "react";

interface Params {
  devicePowerData: Record<
    string,
    { energy: number; power: number; deviceName: string; lastUpdated: string }
  >;
  tvEnergyWh: number;
  unitPrice?: number; // 원/kWh
}

export function useCostCalculation({
  devicePowerData,
  tvEnergyWh,
  unitPrice = 120,
}: Params) {
  const calculateEstimatedCost = useMemo(() => {
    let totalEnergyWh = 0;
    Object.values(devicePowerData).forEach((data) => {
      totalEnergyWh += data.energy;
    });
    totalEnergyWh += tvEnergyWh;

    const totalEnergyKwh = totalEnergyWh / 1000;
    const estimatedCost = totalEnergyKwh * unitPrice;

    const deviceCount =
      Object.keys(devicePowerData).length + (tvEnergyWh > 0 ? 1 : 0);

    return {
      totalEnergyKwh: Math.round(totalEnergyKwh * 100) / 100,
      estimatedCost: Math.round(estimatedCost * 100) / 100,
      deviceCount,
    };
  }, [devicePowerData, tvEnergyWh, unitPrice]);

  return { calculateEstimatedCost } as const;
}
