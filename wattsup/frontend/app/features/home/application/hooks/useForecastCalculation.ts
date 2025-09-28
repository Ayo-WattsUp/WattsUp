import { useEffect, useState } from "react";

export const useForecastCalculation = () => {
  const [forecastExtraCost, setForecastExtraCost] = useState(0);

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        const res = await fetch(
          "https://j13a201a.p.ssafy.io/api/v1/forecasts?houseId=H019",
          { credentials: "include" }
        );
        if (!res.ok) throw new Error("forecast api failed");
        const json = await res.json();
        if (!json?.success || !Array.isArray(json?.data)) {
          setForecastExtraCost(0);
          return;
        }
        const ALLOWED = new Set(["ch02", "ch06", "ch11", "ch13"]);
        const totalWh = json.data.reduce((acc: number, item: any) => {
          if (!ALLOWED.has(item?.device_id)) return acc;
          if (item?.days && typeof item.days === "object") {
            const sum = Object.values(item.days).reduce(
              (s: number, v: any) => s + Number(v || 0),
              0
            );
            return acc + sum;
          }
          return acc;
        }, 0);
        const totalKwh = totalWh / 1000;
        const UNIT = 121.32;
        setForecastExtraCost(Math.round(totalKwh * UNIT));
      } catch (e) {
        console.warn("forecast fetch error", e);
        setForecastExtraCost(0);
      }
    };
    fetchForecast();
  }, []);

  return { forecastExtraCost };
};
