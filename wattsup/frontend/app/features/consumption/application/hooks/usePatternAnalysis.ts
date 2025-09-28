import { useCallback, useEffect, useMemo, useState } from "react";
import { mockMonthlyReportData } from "../../../../shared/data/mockData";
import type { MonthlyReportResponse } from "../../../../shared/types/chartTypes";
import {
  calculateWeeklyAverageUsageHours,
  calculateMostUsedDayOfWeek,
  calculateMostUsedDevice,
  calculateSingleDeviceWeeklyAverageHours,
  calculateSingleDeviceMostUsedDay,
  calculateDeviceEfficiency,
  convertDeviceDataForChart,
} from "../../../../shared/utils/patternCalculations";
import PatternCacheManager from "../../../../shared/utils/patternCache";
import { formatHourToAmPmDetailed } from "../../../../shared/utils/patternUtils";

type DevicePattern = {
  weeklyAverageHours: number;
  mostUsedDay: { day: string; usage: number };
  efficiency: string;
  peakTime: string;
  chartData: { day: string; usage: number }[];
  dateRange: string;
};

type UsePatternAnalysisParams = {
  selectedDeviceId: number | null;
  weeklyAnalysis:
    | {
        primaryUsageHour: number;
        peakDay: { date: string };
        mostUsedDevice: { name: string };
      }
    | undefined;
  deviceWeeklyUsage:
    | {
        weeklyAverageHours: number;
        peakHour: number;
        mostUsedDay: { day: string };
        efficiency?: string;
        deviceId?: string;
        chartData?: { day: string; usage: number }[];
      }
    | undefined;
  houseWeeklyUsage: { weeklyAverageHours: number } | undefined;
  availableDevices: any[];
  appliances: Array<{ deviceId: number; deviceName: string; category: string }>;
  analyzeDevice: (deviceId: string) => void;
};

export function usePatternAnalysis(params: UsePatternAnalysisParams) {
  const {
    selectedDeviceId,
    weeklyAnalysis,
    deviceWeeklyUsage,
    houseWeeklyUsage,
    availableDevices,
    appliances,
    analyzeDevice,
  } = params;

  const getYesterday = () => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);
    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, "0");
    const day = String(yesterday.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [baseDate] = useState(getYesterday());

  const [patternAnalysis, setPatternAnalysis] = useState({
    weeklyAverageHours: 0,
    mostUsedDay: { day: "", usage: 0 },
    mostUsedDevice: { deviceName: "", usage: 0 },
  });

  const [devicePatternAnalysisMap, setDevicePatternAnalysisMap] = useState<
    Map<number, DevicePattern>
  >(new Map());

  const stableDeviceWeeklyHours = useMemo(() => {
    return (
      deviceWeeklyUsage?.weeklyAverageHours ||
      (selectedDeviceId
        ? devicePatternAnalysisMap.get(selectedDeviceId)?.weeklyAverageHours ||
          0
        : 0)
    );
  }, [
    deviceWeeklyUsage?.weeklyAverageHours,
    selectedDeviceId,
    devicePatternAnalysisMap,
  ]);

  const stableHouseWeeklyHours = useMemo(() => {
    return (
      houseWeeklyUsage?.weeklyAverageHours || patternAnalysis.weeklyAverageHours
    );
  }, [
    houseWeeklyUsage?.weeklyAverageHours,
    patternAnalysis.weeklyAverageHours,
  ]);

  const devicePatternAnalysis = useMemo<DevicePattern>(() => {
    const fallback: DevicePattern = {
      weeklyAverageHours: 0,
      mostUsedDay: { day: "", usage: 0 },
      efficiency: "보통",
      peakTime: deviceWeeklyUsage
        ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
        : "오후",
      chartData: [],
      dateRange: "",
    };

    if (!selectedDeviceId) return fallback;
    const cached = devicePatternAnalysisMap.get(selectedDeviceId);
    if (!cached) return fallback;
    return {
      ...cached,
      peakTime: deviceWeeklyUsage
        ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
        : cached.peakTime,
      weeklyAverageHours:
        deviceWeeklyUsage?.weeklyAverageHours || cached.weeklyAverageHours,
    };
  }, [selectedDeviceId, devicePatternAnalysisMap, deviceWeeklyUsage]);

  const getApiDeviceByCategory = useCallback(
    (category: string, apiDevices: any[]): any | null => {
      const categoryKeywords: { [key: string]: string[] } = {
        AirConditioner: ["air conditioner", "airconditioner"],
        Television: ["tv"],
        Washer: ["washer"],
        Dryer: ["dryer"],
        Refrigerator: ["refrigerator"],
      };
      const keywords = categoryKeywords[category];
      if (!keywords) return null;
      return apiDevices.find((device) => {
        const deviceName = device.name?.toLowerCase() || "";
        return keywords.some((keyword) => deviceName.includes(keyword));
      });
    },
    []
  );

  const calculateDevicePattern = useCallback(
    (deviceId: number | null) => {
      if (!deviceId) return;
      const device = appliances.find((d) => d.deviceId === deviceId);
      if (!device) return;
      const category = device.category;
      const matchedApiDevice = getApiDeviceByCategory(
        category,
        availableDevices
      );
      if (!matchedApiDevice) {
        console.warn(
          `⚠️ ${category} 카테고리에 매칭되는 API 기기를 찾을 수 없습니다.`
        );
        return;
      }

      const cacheKey = `${category}_${matchedApiDevice.deviceId}`;
      if (PatternCacheManager.hasDevicePatternCache(cacheKey)) {
        const cachedDevicePattern =
          PatternCacheManager.getCachedDevicePattern(cacheKey);
        if (cachedDevicePattern) {
          setDevicePatternAnalysisMap((prev) => {
            const newMap = new Map(prev);
            newMap.set(deviceId, cachedDevicePattern);
            return newMap;
          });
          return;
        }
      }

      const getMockDeviceName = (category: string, deviceId: number) => {
        const mockDevices = [
          "삼성 무풍에어컨",
          "LG 디오스 냉장고",
          "삼성 세탁기",
          "LG 스마트TV",
        ];
        switch (category.toLowerCase()) {
          case "airconditioner":
          case "air_conditioner":
          case "에어컨":
            return "삼성 무풍에어컨";
          case "refrigerator":
          case "냉장고":
            return "LG 디오스 냉장고";
          case "washing_machine":
          case "washingmachine":
          case "세탁기":
            return "삼성 세탁기";
          case "tv":
          case "television":
            return "LG 스마트TV";
          case "dryer":
          case "건조기":
            return mockDevices[deviceId % mockDevices.length];
          default:
            return mockDevices[deviceId % mockDevices.length];
        }
      };

      const mockDeviceName = getMockDeviceName(category, deviceId);
      const data = mockMonthlyReportData as MonthlyReportResponse;
      const weeklyAverageHours = calculateSingleDeviceWeeklyAverageHours(
        data,
        mockDeviceName,
        baseDate
      );
      const mostUsedDay = calculateSingleDeviceMostUsedDay(
        data,
        mockDeviceName,
        baseDate
      );
      const efficiency = calculateDeviceEfficiency(
        data,
        mockDeviceName,
        baseDate
      );
      const { chartData, dateRange } = convertDeviceDataForChart(
        data,
        mockDeviceName,
        baseDate
      );
      const peakTime = weeklyAnalysis
        ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour)
        : "오후";

      const calculatedDevicePattern: DevicePattern = {
        weeklyAverageHours,
        mostUsedDay,
        efficiency,
        peakTime,
        chartData,
        dateRange,
      };

      setDevicePatternAnalysisMap((prev) => {
        const newMap = new Map(prev);
        newMap.set(deviceId, calculatedDevicePattern);
        return newMap;
      });
      PatternCacheManager.saveDevicePattern(cacheKey, calculatedDevicePattern);
    },
    [appliances, baseDate, availableDevices, weeklyAnalysis]
  );

  // overall pattern calculation + warmup cache
  useEffect(() => {
    try {
      if (PatternCacheManager.hasOverallPatternCache()) {
        const cached = PatternCacheManager.getCachedOverallPattern();
        if (cached) {
          setPatternAnalysis(cached);
          return;
        }
      }
      const data = mockMonthlyReportData as MonthlyReportResponse;
      const weeklyAverageHours = calculateWeeklyAverageUsageHours(
        data,
        baseDate
      );
      const mostUsedDay = calculateMostUsedDayOfWeek(data, baseDate);
      const mostUsedDevice = calculateMostUsedDevice(data, baseDate);
      const calculated = { weeklyAverageHours, mostUsedDay, mostUsedDevice };
      setPatternAnalysis(calculated);
      PatternCacheManager.saveOverallPattern(calculated);

      if (appliances.length > 0) {
        appliances.forEach((device) => {
          const category = device.category;
          const cacheKey = `${category}_${device.deviceId}`;
          if (PatternCacheManager.hasDevicePatternCache(cacheKey)) return;

          const getMockDeviceName = (category: string, deviceId: number) => {
            const mockDevices = [
              "삼성 무풍에어컨",
              "LG 디오스 냉장고",
              "삼성 세탁기",
              "LG 스마트TV",
            ];
            switch (category.toLowerCase()) {
              case "airconditioner":
              case "air_conditioner":
              case "에어컨":
                return "삼성 무풍에어컨";
              case "refrigerator":
              case "냉장고":
                return "LG 디오스 냉장고";
              case "washing_machine":
              case "washingmachine":
              case "세탁기":
                return "삼성 세탁기";
              case "tv":
              case "television":
                return "LG 스마트TV";
              case "dryer":
              case "건조기":
                return mockDevices[device.deviceId % mockDevices.length];
              default:
                return mockDevices[device.deviceId % mockDevices.length];
            }
          };

          const mockDeviceName = getMockDeviceName(category, device.deviceId);
          const weeklyAverageHours = calculateSingleDeviceWeeklyAverageHours(
            data,
            mockDeviceName,
            baseDate
          );
          const mostUsedDay = calculateSingleDeviceMostUsedDay(
            data,
            mockDeviceName,
            baseDate
          );
          const efficiency = calculateDeviceEfficiency(
            data,
            mockDeviceName,
            baseDate
          );
          const { chartData, dateRange } = convertDeviceDataForChart(
            data,
            mockDeviceName,
            baseDate
          );
          const calculatedDevicePattern: DevicePattern = {
            weeklyAverageHours,
            mostUsedDay,
            efficiency,
            peakTime: "오후",
            chartData,
            dateRange,
          };
          PatternCacheManager.saveDevicePattern(
            cacheKey,
            calculatedDevicePattern
          );
        });
      }
    } catch (e) {
      console.error("패턴 데이터 로딩 실패:", e);
    }
  }, [baseDate, appliances]);

  // bulk load from cache or calculate per device
  useEffect(() => {
    if (appliances.length === 0 || availableDevices.length === 0) return;
    appliances.forEach((device) => {
      const category = device.category;
      const matchedApiDevice = getApiDeviceByCategory(
        category,
        availableDevices
      );
      if (!matchedApiDevice) return;
      const cacheKey = `${category}_${matchedApiDevice.deviceId}`;
      if (devicePatternAnalysisMap.has(device.deviceId)) return;
      if (PatternCacheManager.hasDevicePatternCache(cacheKey)) {
        const cached = PatternCacheManager.getCachedDevicePattern(cacheKey);
        if (cached) {
          setDevicePatternAnalysisMap((prev) => {
            const newMap = new Map(prev);
            newMap.set(device.deviceId, cached);
            return newMap;
          });
        }
      } else {
        calculateDevicePattern(device.deviceId);
      }
    });
  }, [appliances.length, availableDevices.length]);

  // analyze selected device via API when selection changes
  useEffect(() => {
    if (
      !selectedDeviceId ||
      availableDevices.length === 0 ||
      appliances.length === 0
    )
      return;
    const selectedDevice = appliances.find(
      (d) => d.deviceId === selectedDeviceId
    );
    if (!selectedDevice) return;
    const matchedApiDevice = getApiDeviceByCategory(
      selectedDevice.category,
      availableDevices
    );
    if (!matchedApiDevice) return;
    if (
      deviceWeeklyUsage &&
      deviceWeeklyUsage.deviceId === matchedApiDevice.deviceId
    )
      return;
    analyzeDevice(matchedApiDevice.deviceId);
  }, [selectedDeviceId, availableDevices.length, appliances.length]);

  return {
    baseDate,
    patternAnalysis,
    devicePatternAnalysis,
    stableHouseWeeklyHours,
    stableDeviceWeeklyHours,
    getApiDeviceByCategory,
    calculateDevicePattern,
  };
}

export type UsePatternAnalysisReturn = ReturnType<typeof usePatternAnalysis>;
