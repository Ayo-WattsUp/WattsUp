import { useCallback, useMemo } from "react";
import {
  convertToMonthlyData,
  calculateMaxUsage,
  getCurrentMonthInfo,
} from "../../../../shared/utils/monthlyDataConverter";
import type { MonthlyReportResponse } from "../../../../shared/types/chartTypes";

type PowerDeltasDay = {
  timestamp: string;
  houses?: Array<{
    houseId: string;
    appliances: Array<{
      deviceId: string;
      name: string;
      power_delta?: number[];
    }>;
  }>;
};

type ForecastDayMap = Record<string, number>;

type ForecastEntry = {
  name: string; // "main panel"
  start_date: string;
  end_date: string;
  days: ForecastDayMap;
};

export function useMonthlyDataConverter() {
  const convertPowerDeltasToMonthlyData = useCallback(
    (data: PowerDeltasDay[], houseId: string = "H019") => {
      if (!data || data.length === 0) {
        return [] as Array<{
          day: number;
          date: string;
          actualUsage: number | null;
          predictedUsage: number | null;
          isToday: boolean;
        }>;
      }

      const dailyData: Array<{
        day: number;
        date: string;
        actualUsage: number | null;
        predictedUsage: number | null;
        isToday: boolean;
      }> = [];

      const targetDeviceIds = ["ch02", "ch06", "ch11", "ch13"]; // 주요 기기

      const today = new Date();
      const koreaToday = new Date(
        today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
      );
      const todayDateString = koreaToday.toISOString().split("T")[0];
      const todayDayOfMonth = koreaToday.getDate();

      data.forEach((day) => {
        const date = new Date(day.timestamp);
        const dayOfMonth = date.getDate();
        const dateString = date.toISOString().split("T")[0];
        const isToday = dateString === todayDateString;
        if (dayOfMonth > todayDayOfMonth) {
          return;
        }
        const house =
          day.houses?.find((h) => h.houseId === houseId) ||
          (day.houses && day.houses[0]);
        if (house) {
          let dailyTotalUsage = 0;
          const myDevices = house.appliances.filter((appliance) =>
            targetDeviceIds.includes(appliance.deviceId)
          );
          myDevices.forEach((appliance) => {
            if (appliance.power_delta && appliance.power_delta.length === 24) {
              const applianceTotal = appliance.power_delta.reduce(
                (sum: number, val: number) => sum + Math.abs(val),
                0
              );
              dailyTotalUsage += applianceTotal;
            }
          });
          dailyData.push({
            day: dayOfMonth,
            date: dateString,
            actualUsage: Math.round(dailyTotalUsage * 100) / 100,
            predictedUsage: null,
            isToday,
          });
        }
      });

      dailyData.sort((a, b) => a.day - b.day);

      let cumulativeUsage = 0;
      const cumulativeData = dailyData.map((item) => {
        if (item.actualUsage !== null) {
          cumulativeUsage += item.actualUsage;
          return {
            ...item,
            actualUsage: Math.round(cumulativeUsage * 100) / 100,
          };
        }
        return item;
      });

      return cumulativeData;
    },
    []
  );

  const convertPowerDeltasToMonthlyDataWithForecast = useCallback(
    (powerDeltasData: PowerDeltasDay[], forecast: ForecastEntry[]) => {
      const actualData = convertPowerDeltasToMonthlyData(powerDeltasData);
      if (!forecast || forecast.length === 0) {
        return actualData;
      }
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];
      const mainPanelForecast = forecast.find((f) => f.name === "main panel");
      if (!mainPanelForecast) {
        return actualData;
      }
      const lastActualData = actualData[actualData.length - 1];
      const lastCumulativeValue = lastActualData?.actualUsage || 0;
      const lastActualDate = lastActualData?.date;
      let cumulativeValue = lastCumulativeValue;
      const lastActualDateObj = new Date(lastActualDate || todayStr);
      const endOfMonth = new Date(
        lastActualDateObj.getFullYear(),
        lastActualDateObj.getMonth() + 1,
        0
      );
      const allDates: string[] = [];
      for (
        let d = new Date(lastActualDateObj);
        d <= endOfMonth;
        d.setDate(d.getDate() + 1)
      ) {
        allDates.push(d.toISOString().split("T")[0]);
      }
      const forecastChartData = allDates.map((date, index) => {
        const forecastUsage = mainPanelForecast.days[date];
        let usage = 0;
        if (forecastUsage !== undefined) {
          usage = forecastUsage as number;
        } else {
          const avgUsage =
            Object.values(mainPanelForecast.days).reduce(
              (sum: number, val: unknown) => sum + (val as number),
              0
            ) / Object.keys(mainPanelForecast.days).length;
          usage = avgUsage;
        }
        cumulativeValue += usage;
        return {
          day: (lastActualData?.day || 0) + index + 1,
          date,
          actualUsage: null,
          predictedUsage: Math.round(cumulativeValue * 100) / 100,
          isToday: date === todayStr,
        };
      });
      return [...actualData, ...forecastChartData];
    },
    [convertPowerDeltasToMonthlyData]
  );

  const buildMonthlyData = useCallback(
    (
      monthlyPowerDeltasData: PowerDeltasDay[] | undefined,
      forecastData: { data?: ForecastEntry[] } | undefined,
      baseDate: string,
      monthlyPowerDeltasLoading: boolean,
      mockMonthlyReportData: MonthlyReportResponse
    ) => {
      if (monthlyPowerDeltasData && monthlyPowerDeltasData.length > 0) {
        if (forecastData && forecastData.data && forecastData.data.length > 0) {
          return convertPowerDeltasToMonthlyDataWithForecast(
            monthlyPowerDeltasData,
            forecastData.data
          );
        }
        return convertPowerDeltasToMonthlyData(monthlyPowerDeltasData);
      }
      return convertToMonthlyData(mockMonthlyReportData, baseDate);
    },
    [
      convertPowerDeltasToMonthlyData,
      convertPowerDeltasToMonthlyDataWithForecast,
    ]
  );

  return {
    convertPowerDeltasToMonthlyData,
    convertPowerDeltasToMonthlyDataWithForecast,
    buildMonthlyData,
    calculateMaxUsage,
    getCurrentMonthInfo,
  };
}

export type UseMonthlyDataConverterReturn = ReturnType<
  typeof useMonthlyDataConverter
>;
