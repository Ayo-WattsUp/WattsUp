import { useMemo } from "react";
import { usePowerDeltas } from "./usePowerDeltas";
import type { PowerDeltaData } from "../../domain/PowerDeltas";

export const useMonthlyCalculation = () => {
  const monthlyPowerDeltasRequest = useMemo(() => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const firstDay = new Date(
      koreaToday.getFullYear(),
      koreaToday.getMonth(),
      1
    );
    const diffDays =
      Math.ceil(
        (koreaToday.getTime() - firstDay.getTime()) / (1000 * 60 * 60 * 24)
      ) + 1;
    return { days: Math.max(diffDays, 1) };
  }, []);

  const { data: monthlyPowerDeltas } = usePowerDeltas(
    monthlyPowerDeltasRequest
  );

  const monthlyKwh = useMemo(() => {
    if (!monthlyPowerDeltas || monthlyPowerDeltas.length === 0) return 0;
    const HOUSE_ID = "H019";
    const TARGETS = ["ch02", "ch06", "ch11", "ch13"];
    let sum = 0;

    monthlyPowerDeltas.forEach((day: PowerDeltaData) => {
      const house = day.houses?.find((h) => h.houseId === HOUSE_ID);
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

    return Math.round(sum * 100) / 100;
  }, [monthlyPowerDeltas]);

  const monthlyCost = useMemo(() => {
    const UNIT = 121.32;
    return Math.round(monthlyKwh * UNIT * 100) / 100;
  }, [monthlyKwh]);

  return { monthlyPowerDeltasRequest, monthlyKwh, monthlyCost };
};
