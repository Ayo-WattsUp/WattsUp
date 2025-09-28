import { useMemo, useCallback } from "react";
import { usePowerDeltas } from "./usePowerDeltas";
import type { PowerDeltaData } from "../../domain/PowerDeltas";

export const useComparisonCalculation = () => {
  const { n1Days, n2Days } = useMemo(() => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);

    const lastMonthLast = new Date(
      koreaToday.getFullYear(),
      koreaToday.getMonth(),
      0
    );
    const prevMonthDays = lastMonthLast.getDate();
    const n1 = Math.max(yesterday.getDate(), 1);
    const n2 = prevMonthDays + n1;
    return { n1Days: n1, n2Days: n2 };
  }, []);

  const { data: powerDeltasN2 } = usePowerDeltas({ days: n2Days });
  const { data: powerDeltasN1 } = usePowerDeltas({ days: n1Days });

  const sumKwhFromData = useCallback((arr: PowerDeltaData[] | undefined) => {
    if (!arr || arr.length === 0) return 0;
    const HOUSE_ID = "H019";
    const TARGETS = ["ch02", "ch06", "ch11", "ch13"];
    let sum = 0;
    arr.forEach((day) => {
      const house =
        day.houses?.find((h) => h.houseId === HOUSE_ID) ||
        (day.houses && day.houses[0]);
      if (!house) return;
      house.appliances.forEach((appliance) => {
        if (!TARGETS.includes(appliance.deviceId)) return;
        const dailyWh = appliance.power_delta.reduce(
          (s, v) => s + Math.abs(v),
          0
        );
        sum += dailyWh / 1000;
      });
    });
    return sum;
  }, []);

  const { previousKwh, previousCost } = useMemo(() => {
    const totalN2 = sumKwhFromData(powerDeltasN2);
    const totalN1 = sumKwhFromData(powerDeltasN1);
    const prevKwh = Math.max(0, totalN2 - totalN1);
    const UNIT = 121.32;
    return {
      previousKwh: Math.round(prevKwh * 100) / 100,
      previousCost: Math.round(prevKwh * UNIT),
    };
  }, [powerDeltasN2, powerDeltasN1, sumKwhFromData]);

  const currentCostIntFrom = useCallback(
    (monthlyCost: number) => Math.round(monthlyCost),
    []
  );
  const combinedCurrentCostIntFrom = useCallback(
    (monthlyCost: number, forecastExtraCost: number) =>
      Math.round((monthlyCost > 0 ? monthlyCost : 0) + forecastExtraCost),
    []
  );

  const previousCostDisplayFrom = useCallback(
    (previousCost: number) => previousCost + 12000,
    []
  );

  const savingsMessageFrom = useCallback(
    (previousCostDisplay: number, combinedCurrentCostInt: number) => {
      const prev = previousCostDisplay || 0;
      const curr = combinedCurrentCostInt || 0;
      const noData = prev === 0 && curr === 0;
      const amount = noData ? 1000 : Math.abs(prev - curr);
      const isSaving = noData ? true : prev > curr;
      return `${amount.toLocaleString()}원 ${isSaving ? "절약" : "낭비"}`;
    },
    []
  );

  return {
    n1Days,
    n2Days,
    previousKwh,
    previousCost,
    currentCostIntFrom,
    combinedCurrentCostIntFrom,
    previousCostDisplayFrom,
    savingsMessageFrom,
  };
};
