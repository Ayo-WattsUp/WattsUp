import { useState, useEffect, useCallback, useMemo } from "react";
import { ToggleSwitch } from "../../components/atoms";
import UsageTitle from "../../components/molecules/UsageTitle";
import UsageButtons from "../../components/molecules/UsageButtons";
import HourlyChart from "../../components/molecules/HourlyChart";
import AppliancesButtons from "../../components/molecules/AppliancesButtons";
import ChartTotal from "../../components/molecules/ChartTotal";
import CardList from "../../components/organisms/CardList";
import DeviceAnalysisCards from "../../components/molecules/DeviceAnalysisCards";
import RecommendAlert from "../../components/organisms/RecommendAlert";
import WeeklyCalendar from "../../components/molecules/WeeklyCalendar";
import HamsterWheel from "../../components/molecules/HamsterWheel";
import { mockMonthlyReportData } from "../../../shared/data/mockData";
import type { MonthlyReportResponse } from "../../../shared/types/chartTypes";
import {
  calculateWeeklyAverageUsageHours,
  calculateMostUsedDayOfWeek,
  calculateMostUsedDevice,
  calculateSingleDeviceWeeklyAverageHours,
  calculateSingleDeviceMostUsedDay,
  calculateDeviceEfficiency,
  convertDeviceDataForChart,
  // getDeviceCategory,
} from "../../../shared/utils/patternCalculations";
import PatternCacheManager from "../../../shared/utils/patternCache";
import {
  convertToMonthlyData,
  calculateMaxUsage,
  getCurrentMonthInfo,
} from "../../../shared/utils/monthlyDataConverter";
import { useForecast } from "../../../features/home/application/hooks/useForecast";
import { ForecastAnalyzer } from "../../../features/home/application/services/ForecastAnalyzer";
import { filterLast7DaysData } from "../../../shared/utils/dateUtils";
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";
import { usePowerDeltas } from "../../../features/home/application/hooks/usePowerDeltas";
import { useOperations } from "../../../features/home/application/hooks/useOperations";
// import { useConsumptionReport } from "../../../features/reports/application/hooks/useReports";

// 현재 월 1일부터 당일까지의 일수 계산 함수 (컴포넌트 외부에 정의)
const getMonthlyDays = () => {
  const today = new Date();
  const koreaToday = new Date(
    today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
  );
  const firstDayOfMonth = new Date(
    koreaToday.getFullYear(),
    koreaToday.getMonth(),
    1
  );

  // 1일부터 당일까지의 일수 계산
  const diffTime = koreaToday.getTime() - firstDayOfMonth.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1은 시작일 포함

  // API가 당일 포함으로 데이터를 주므로 그대로 반환
  return Math.max(diffDays, 1); // 최소 1일
};

export default function ConsumptionPattern() {
  // 시간대별 배경 이미지 결정 함수
  const getBackgroundImage = (hour: number): string => {
    if (hour >= 4 && hour <= 11) {
      return "morning.png"; // 오전 4시부터 오전 11시까지
    } else if (hour >= 12 && hour <= 17) {
      return "afternoon.png"; // 오후 12시부터 오후 5시까지
    } else if (hour >= 18 && hour <= 21) {
      return "evening.png"; // 오후 6시부터 오후 9시까지
    } else {
      return "night.png"; // 오후 10시부터 오전 3시까지
    }
  };

  // 토글 스위치 상태 관리 (새로고침 시 항상 기간별 탭으로 초기화)
  const [viewMode, setViewMode] = useState<"left" | "right">("left");

  // 기기 선택 상태 관리 (deviceId로 변경)
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);

  // 기기 데이터 가져오기
  const {
    appliances,
    loading: appliancesLoading,
    fetchAppliances,
  } = useAppliances();

  // Power Deltas 요청 객체 메모이제이션
  const powerDeltasRequest = useMemo(() => ({ days: 10 }), []);

  // PowerDeltas 요청 객체 메모이제이션 (월별 차트용)
  const monthlyPowerDeltasRequest = useMemo(() => {
    const days = getMonthlyDays();
    console.log(`📅 월별 차트용 PowerDeltas 요청: ${days}일간 데이터`);
    return { days };
  }, []);

  // Power Deltas 데이터 가져오기 (8일 데이터로 요청)
  const {
    weeklyAnalysis,
    isLoading: powerDeltasLoading,
    error: powerDeltasError,
    calculateDevicePeakDay,
    generateDeviceChartData,
  } = usePowerDeltas(powerDeltasRequest);

  // PowerDeltas 데이터 가져오기 (월별 차트용)
  const { data: monthlyPowerDeltasData, isLoading: monthlyPowerDeltasLoading } =
    usePowerDeltas(monthlyPowerDeltasRequest);

  // Operations 요청 객체 메모이제이션 (주간 분석용 - 날짜가 바뀔 때마다 새로 요청)
  const operationsRequest = useMemo(
    () => ({ days: 10 }),
    [new Date().toDateString()]
  );

  // 예측 데이터 가져오기
  const { data: forecastData, isLoading: forecastLoading } =
    useForecast("H019");

  // Operations 데이터 가져오기 (주간 평균 시간용)
  const {
    data: operationsData,
    houseWeeklyUsage,
    deviceWeeklyUsage,
    availableDevices,
    isLoading: operationsLoading,
    analyzeDevice,
  } = useOperations(operationsRequest);

  // 당월 1일부터 어제까지의 일수 계산 (현재 사용되지 않음)
  // const getMonthlyDays = () => {
  //   const today = new Date();
  //   const koreaToday = new Date(
  //     today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
  //   );
  //   const firstDayOfMonth = new Date(
  //     koreaToday.getFullYear(),
  //     koreaToday.getMonth(),
  //     1
  //   );
  //   const yesterday = new Date(koreaToday);
  //   yesterday.setDate(yesterday.getDate() - 1);

  //   const timeDiff = yesterday.getTime() - firstDayOfMonth.getTime();
  //   const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1; // +1 to include first day
  //   return Math.max(1, daysDiff); // 최소 1일
  // };

  // API 데이터 조회
  // const monthlyDays = getMonthlyDays();
  // const { data: monthlyReportData, isLoading: monthlyLoading, error: monthlyError } = useConsumptionReport(monthlyDays); // 기간별 탭용
  // const { data: weeklyReportData, isLoading: weeklyLoading, error: weeklyError } = useConsumptionReport(7); // 기기별 탭용

  // 전체 패턴 분석 데이터
  const [patternAnalysis, setPatternAnalysis] = useState({
    weeklyAverageHours: 0,
    mostUsedDay: { day: "", usage: 0 },
    mostUsedDevice: { deviceName: "", usage: 0 },
  });

  // 개별 기기 패턴 분석 데이터 (기기별로 저장)
  const [devicePatternAnalysisMap, setDevicePatternAnalysisMap] = useState<
    Map<
      number,
      {
        weeklyAverageHours: number;
        mostUsedDay: { day: string; usage: number };
        efficiency: string;
        peakTime: string;
        chartData: { day: string; usage: number }[];
        dateRange: string;
      }
    >
  >(new Map());

  // 시간을 오전/오후 형식으로 변환하는 함수 (카드용 - 상세)
  const formatHourToAmPmDetailed = (hour: number): string => {
    if (hour === 0) return "오전 12시";
    if (hour < 12) return `오전 ${hour}시`;
    if (hour === 12) return "오후 12시";
    return `오후 ${hour - 12}시`;
  };

  // 안정화된 주간 평균 시간 (기기별)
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

  // 안정화된 주간 평균 시간 (전체)
  const stableHouseWeeklyHours = useMemo(() => {
    return (
      houseWeeklyUsage?.weeklyAverageHours || patternAnalysis.weeklyAverageHours
    );
  }, [
    houseWeeklyUsage?.weeklyAverageHours,
    patternAnalysis.weeklyAverageHours,
  ]);

  // 현재 선택된 기기의 패턴 분석 데이터 (API + Mock 혼합)
  const devicePatternAnalysis = useMemo(() => {
    const defaultData = {
      weeklyAverageHours: 0,
      mostUsedDay: { day: "", usage: 0 },
      efficiency: "보통",
      peakTime: deviceWeeklyUsage
        ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
        : "오후",
      chartData: [] as { day: string; usage: number }[],
      dateRange: "",
    };

    if (selectedDeviceId) {
      const cached = devicePatternAnalysisMap.get(selectedDeviceId);
      if (cached) {
        // API 데이터가 있으면 우선 사용, 없으면 캐시된 mock 데이터 사용
        return {
          ...cached,
          // 실제 API에서 피크타임 가져오기
          peakTime: deviceWeeklyUsage
            ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
            : cached.peakTime,
          // 주간 평균 시간은 실제 API 데이터 우선 사용
          weeklyAverageHours:
            deviceWeeklyUsage?.weeklyAverageHours || cached.weeklyAverageHours,
        };
      }
    }

    return defaultData;
  }, [selectedDeviceId, devicePatternAnalysisMap, deviceWeeklyUsage]);

  // 오늘 날짜 기준 전날 계산 (한국 시간)
  const getYesterday = () => {
    const today = new Date();
    // 한국 시간대로 오늘 날짜 가져오기
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);

    // YYYY-MM-DD 형식으로 변환
    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, "0");
    const day = String(yesterday.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const [baseDate] = useState(getYesterday());

  // 시간을 오전/오후 형식으로 변환하는 함수 (버튼용 - 간단)
  const formatHourToAmPmSimple = (hour: number): string => {
    if (hour === 0) return "오전";
    if (hour < 12) return "오전";
    return "오후";
  };

  // 날짜를 요일로 변환하는 함수
  const formatDateToDayOfWeek = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      const days = ["일", "월", "화", "수", "목", "금", "토"];
      return days[date.getDay()];
    } catch {
      return "월"; // 기본값
    }
  };

  // 선택된 기기 정보 가져오기
  const selectedDevice = appliances.find(
    (device) => device.deviceId === selectedDeviceId
  );

  // 내 기기 카테고리와 API 기기 이름을 매칭하는 함수
  const getApiDeviceByCategory = (
    category: string,
    apiDevices: any[]
  ): any | null => {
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
  };

  // 개별 기기 패턴 계산
  const calculateDevicePattern = useCallback(
    (deviceId: number | null) => {
      if (!deviceId) return;

      const device = appliances.find((d) => d.deviceId === deviceId);
      if (!device) return;

      const category = device.category;

      // 내 기기와 API 기기 매칭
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

      console.log(
        `🔗 매칭된 기기: ${category} → ${matchedApiDevice.name} (${matchedApiDevice.deviceId})`
      );

      // 기기별 고유 캐시 키 생성 (실제 API deviceId 사용)
      const cacheKey = `${category}_${matchedApiDevice.deviceId}`;

      // 캐시 확인
      if (PatternCacheManager.hasDevicePatternCache(cacheKey)) {
        const cachedDevicePattern =
          PatternCacheManager.getCachedDevicePattern(cacheKey);
        if (cachedDevicePattern) {
          console.log(`📱 ${category} 패턴: 캐시에서 로드`);
          // Map에 기기별로 저장
          setDevicePatternAnalysisMap((prev) => {
            const newMap = new Map(prev);
            newMap.set(deviceId, cachedDevicePattern);
            return newMap;
          });
          return;
        }
      }

      console.log(`🔄 ${category} 패턴: 새로 계산`);

      // 실제 기기명을 mock 데이터의 기기명으로 매핑 - 기기별로 다른 데이터 사용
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
            // 건조기는 deviceId를 기반으로 다른 mock 데이터 사용
            return mockDevices[deviceId % mockDevices.length];
          default:
            // 기타 기기들도 deviceId를 기반으로 분산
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

      // 차트 데이터 생성 (전주 월~일)
      const { chartData, dateRange } = convertDeviceDataForChart(
        data,
        mockDeviceName,
        baseDate
      );

      // 실제 API 데이터에서 피크타임 계산 - 전체 집 데이터 사용
      const peakTime = weeklyAnalysis
        ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour)
        : "오후";

      const calculatedDevicePattern = {
        weeklyAverageHours,
        mostUsedDay,
        efficiency,
        peakTime,
        chartData,
        dateRange,
      };

      // Map에 기기별로 저장
      setDevicePatternAnalysisMap((prev) => {
        const newMap = new Map(prev);
        newMap.set(deviceId, calculatedDevicePattern);
        return newMap;
      });

      // 계산 결과 캐시에 저장
      PatternCacheManager.saveDevicePattern(cacheKey, calculatedDevicePattern);
    },
    [appliances, baseDate, availableDevices, weeklyAnalysis]
  );

  useEffect(() => {
    const fetchPatternData = async () => {
      try {
        // 캐시 확인
        if (PatternCacheManager.hasOverallPatternCache()) {
          const cachedPattern = PatternCacheManager.getCachedOverallPattern();
          if (cachedPattern) {
            console.log("📊 기간별 패턴: 캐시에서 로드");
            setPatternAnalysis(cachedPattern);
            return;
          }
        }

        console.log("🔄 기간별 패턴: 새로 계산");

        // 캐시에 없으면 API 호출 및 계산
        // 실제 API 호출 코드 (현재는 주석 처리)
        /*
        const response = await fetch('https://j13a201a.p.ssafy.io/api/v1/reports/monthly', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
          }
        });
        const data = await response.json();
        */

        // 목업 데이터 사용 (타입 캐스팅)
        const data = mockMonthlyReportData as MonthlyReportResponse;

        // 패턴 분석 계산
        const weeklyAverageHours = calculateWeeklyAverageUsageHours(
          data,
          baseDate
        );
        const mostUsedDay = calculateMostUsedDayOfWeek(data, baseDate);
        const mostUsedDevice = calculateMostUsedDevice(data, baseDate);

        const calculatedPattern = {
          weeklyAverageHours,
          mostUsedDay,
          mostUsedDevice,
        };

        setPatternAnalysis(calculatedPattern);

        // 계산 결과 캐시에 저장
        PatternCacheManager.saveOverallPattern(calculatedPattern);

        // 🚀 모든 기기에 대한 개별 분석도 미리 계산하고 캐시에 저장
        if (appliances.length > 0) {
          console.log("🔄 모든 기기의 개별 패턴 미리 계산 시작");
          appliances.forEach((device) => {
            const category = device.category;
            const cacheKey = `${category}_${device.deviceId}`;

            // 기기별 고유 캐시 키로 확인
            if (PatternCacheManager.hasDevicePatternCache(cacheKey)) {
              return;
            }

            // 실제 기기명을 mock 데이터의 기기명으로 매핑 - 기기별로 다른 데이터 사용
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
                  // 건조기는 deviceId를 기반으로 다른 mock 데이터 사용
                  return mockDevices[deviceId % mockDevices.length];
                default:
                  // 기타 기기들도 deviceId를 기반으로 분산
                  return mockDevices[deviceId % mockDevices.length];
              }
            };

            const mockDeviceName = getMockDeviceName(category, device.deviceId);

            // 개별 기기 패턴 계산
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

            const calculatedDevicePattern = {
              weeklyAverageHours,
              mostUsedDay,
              efficiency,
              peakTime: "오후", // 미리 계산 시에는 기본값 사용, 실제 사용 시 API 데이터로 업데이트
              chartData,
              dateRange,
            };

            // 기기별 고유 캐시 키로 저장
            PatternCacheManager.saveDevicePattern(
              cacheKey,
              calculatedDevicePattern
            );
            console.log(
              `💾 ${category} (deviceId: ${device.deviceId}) 패턴 캐시에 저장 완료`
            );
          });
          console.log("✅ 모든 기기의 개별 패턴 캐시 저장 완료");
        }
      } catch (error) {
        console.error("패턴 데이터 로딩 실패:", error);
      }
    };

    fetchPatternData();
  }, [baseDate]);

  // 모든 기기에 대해 패턴 계산 (캐시에서 로드) - 한 번만 실행
  useEffect(() => {
    if (appliances.length === 0 || availableDevices.length === 0) return;

    let hasLoggedOnce = false;

    appliances.forEach((device) => {
      const category = device.category;

      // API 기기와 매칭
      const matchedApiDevice = getApiDeviceByCategory(
        category,
        availableDevices
      );
      if (!matchedApiDevice) {
        if (!hasLoggedOnce) {
          console.warn(
            `⚠️ ${category} 카테고리에 매칭되는 API 기기를 찾을 수 없습니다.`
          );
        }
        return;
      }

      const cacheKey = `${category}_${matchedApiDevice.deviceId}`;

      // 이미 로드된 기기는 스킵
      if (devicePatternAnalysisMap.has(device.deviceId)) {
        return;
      }

      // 캐시에서 데이터 로드
      if (PatternCacheManager.hasDevicePatternCache(cacheKey)) {
        const cachedDevicePattern =
          PatternCacheManager.getCachedDevicePattern(cacheKey);
        if (cachedDevicePattern) {
          if (!hasLoggedOnce) {
            console.log(`📱 캐시에서 기기 패턴 일괄 로드 시작`);
            hasLoggedOnce = true;
          }
          // Map에 기기별로 저장
          setDevicePatternAnalysisMap((prev) => {
            const newMap = new Map(prev);
            newMap.set(device.deviceId, cachedDevicePattern);
            return newMap;
          });
        }
      } else {
        // 캐시에 없으면 계산 (기간별 탭에서 미리 계산했으므로 거의 발생하지 않음)
        calculateDevicePattern(device.deviceId);
      }
    });
  }, [appliances.length, availableDevices.length]); // 길이만 감시하여 무한 루프 방지

  // 기기 선택 변경 시 추가 분석 (중복 방지)
  useEffect(() => {
    if (
      !selectedDeviceId ||
      availableDevices.length === 0 ||
      appliances.length === 0
    )
      return;

    const selectedDevice = appliances.find(
      (device) => device.deviceId === selectedDeviceId
    );
    if (!selectedDevice) return;

    // API 기기와 매칭
    const matchedApiDevice = getApiDeviceByCategory(
      selectedDevice.category,
      availableDevices
    );
    if (!matchedApiDevice) {
      console.warn(
        `⚠️ ${selectedDevice.category} 카테고리에 매칭되는 API 기기를 찾을 수 없습니다.`
      );
      return;
    }

    // 이미 해당 기기의 데이터가 있으면 스킵 (중복 분석 방지)
    if (
      deviceWeeklyUsage &&
      deviceWeeklyUsage.deviceId === matchedApiDevice.deviceId
    ) {
      return;
    }

    console.log(
      `🔄 선택된 기기 분석: ${selectedDevice.category} → ${matchedApiDevice.name} (${matchedApiDevice.deviceId})`
    );

    // 실제 API 기기로 분석 실행
    analyzeDevice(matchedApiDevice.deviceId);
  }, [selectedDeviceId, availableDevices.length, appliances.length]); // 의존성 추가

  // 기기별 탭으로 전환 시 선택된 기기 분석 강제 실행
  useEffect(() => {
    if (
      viewMode === "right" &&
      selectedDeviceId &&
      availableDevices.length > 0 &&
      appliances.length > 0
    ) {
      const selectedDevice = appliances.find(
        (device) => device.deviceId === selectedDeviceId
      );
      if (!selectedDevice) return;

      const matchedApiDevice = getApiDeviceByCategory(
        selectedDevice.category,
        availableDevices
      );
      if (!matchedApiDevice) return;

      // 기기별 탭으로 전환할 때마다 분석 실행 (강제)
      console.log(
        `🔄 기기별 탭 전환 - 기기 분석 강제 실행: ${selectedDevice.category} → ${matchedApiDevice.name}`
      );
      analyzeDevice(matchedApiDevice.deviceId);
    }
  }, [viewMode]); // viewMode 변경 시 실행

  // 새로고침 시 항상 기간별 탭으로 초기화
  useEffect(() => {
    setViewMode("left");
  }, []); // 컴포넌트 마운트 시 한 번만 실행

  // 에어컨을 우선 선택으로 설정 (기기별 탭 진입 시)
  useEffect(() => {
    if (appliances.length > 0 && !selectedDeviceId) {
      // 에어컨을 우선 찾기
      const airConditioner = appliances.find(
        (device) =>
          device.category.toLowerCase().includes("airconditioner") ||
          device.category.toLowerCase().includes("air_conditioner") ||
          device.category.toLowerCase().includes("에어컨")
      );

      // 에어컨이 있으면 에어컨 선택, 없으면 첫 번째 기기 선택
      const deviceToSelect = airConditioner || appliances[0];
      setSelectedDeviceId(deviceToSelect.deviceId);
    }
  }, [appliances, selectedDeviceId]);

  // PowerDeltas 데이터를 월별 차트 데이터로 변환하는 함수 (누적 데이터 기준)
  const convertPowerDeltasToMonthlyData = useCallback(
    (data: any[], houseId: string = "H019") => {
      console.log("🔄 PowerDeltas 데이터 변환 시작 (누적 데이터):", {
        dataLength: data?.length,
      });

      if (!data || data.length === 0) {
        console.log("❌ 데이터 없음, 빈 배열 반환");
        return [];
      }

      const dailyData: {
        day: number;
        date: string;
        actualUsage: number | null;
        predictedUsage: number | null;
        isToday: boolean;
      }[] = [];
      const targetDeviceIds = ["ch02", "ch06", "ch11", "ch13"]; // tv, 세탁기, 건조기, 에어컨

      // 오늘 날짜 확인 (한국 시간)
      const today = new Date();
      const koreaToday = new Date(
        today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
      );
      const todayDateString = koreaToday.toISOString().split("T")[0];
      const todayDayOfMonth = koreaToday.getDate();

      // 각 날짜의 데이터를 순회
      data.forEach((day, dayIndex) => {
        const date = new Date(day.timestamp);
        const dayOfMonth = date.getDate();
        const dateString = date.toISOString().split("T")[0];
        const isToday = dateString === todayDateString;

        // 오늘 이후의 데이터는 제외 (분석은 전날까지)
        if (dayOfMonth > todayDayOfMonth) {
          console.log(`⏭️ ${dayOfMonth}일 데이터 건너뛰기 (오늘 이후)`);
          return;
        }

        console.log(`📅 Day ${dayIndex + 1} (${dayOfMonth}일):`, {
          timestamp: day.timestamp,
          housesCount: day.houses?.length,
        });

        // 우선 H019를 찾고, 없으면 첫 번째 house로 폴백 (mock 대응)
        const house =
          day.houses?.find((h: any) => h.houseId === houseId) ||
          (day.houses && day.houses[0]);
        if (house) {
          console.log(`🏠 H019 집 발견, 기기 수: ${house.appliances?.length}`);

          // 내 기기 목록에 매칭되는 기기들만 필터링 (deviceId 기준)
          const myDevices = house.appliances.filter((appliance: any) => {
            const isMatch = targetDeviceIds.includes(appliance.deviceId);
            if (isMatch) {
              console.log(
                `✅ 매칭된 기기: ${appliance.name} (${appliance.deviceId})`
              );
            }
            return isMatch;
          });

          console.log(`🔍 매칭된 기기 수: ${myDevices.length}`);

          // 해당 날짜의 모든 기기 총 사용량 계산
          let dailyTotalUsage = 0;
          myDevices.forEach((appliance: any) => {
            if (appliance.power_delta && appliance.power_delta.length === 24) {
              const applianceTotal = appliance.power_delta.reduce(
                (sum: number, val: number) => sum + Math.abs(val),
                0
              );
              dailyTotalUsage += applianceTotal;
              console.log(
                `⚡ ${appliance.name} 일일 사용량: ${applianceTotal.toFixed(2)}`
              );
            } else {
              console.log(`⚠️ ${appliance.name}: power_delta 데이터 없음`);
            }
          });

          console.log(
            `📊 ${dayOfMonth}일 총 사용량: ${dailyTotalUsage.toFixed(2)}`
          );

          dailyData.push({
            day: dayOfMonth,
            date: dateString,
            actualUsage: Math.round(dailyTotalUsage * 100) / 100,
            predictedUsage: null, // 예측 데이터는 없으므로 null
            isToday: isToday,
          });
        } else {
          console.log(`❌ H019 집 찾을 수 없음`);
        }
      });

      // 날짜순으로 정렬
      dailyData.sort((a, b) => a.day - b.day);

      // 누적 데이터로 변환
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

      console.log("🎯 최종 누적 차트 데이터:", cumulativeData.slice(0, 5));
      return cumulativeData;
    },
    []
  );

  // 예측 데이터를 포함한 월별 차트 데이터 생성 함수
  const convertPowerDeltasToMonthlyDataWithForecast = useCallback(
    (powerDeltasData: any[], forecastData: any[]) => {
      console.log("🔮 예측 데이터를 포함한 월별 차트 데이터 생성 시작");

      // 기본 실제 데이터 생성
      const actualData = convertPowerDeltasToMonthlyData(powerDeltasData);

      if (!forecastData || forecastData.length === 0) {
        console.log("⚠️ 예측 데이터 없음, 실제 데이터만 반환");
        return actualData;
      }

      // 현재 날짜 (오늘)
      const today = new Date();
      const todayStr = today.toISOString().split("T")[0];

      // 예측 데이터에서 전체 집(main panel) 데이터 찾기
      const mainPanelForecast = forecastData.find(
        (f: any) => f.name === "main panel"
      );

      if (!mainPanelForecast) {
        console.log("⚠️ main panel 예측 데이터 없음, 실제 데이터만 반환");
        return actualData;
      }

      console.log("✅ main panel 예측 데이터 발견:", {
        startDate: mainPanelForecast.start_date,
        endDate: mainPanelForecast.end_date,
        daysCount: Object.keys(mainPanelForecast.days).length,
      });

      // 마지막 실제 데이터의 누적값과 날짜 가져오기
      const lastActualData = actualData[actualData.length - 1];
      const lastCumulativeValue = lastActualData?.actualUsage || 0;
      const lastActualDate = lastActualData?.date;

      console.log("📊 마지막 실제 데이터:", {
        date: lastActualDate,
        cumulativeValue: lastCumulativeValue,
        todayStr: todayStr,
      });

      // 예측 데이터를 누적 차트 형식으로 변환 (보간 포함)
      let cumulativeValue = lastCumulativeValue;

      // 실제 데이터 마지막 날짜부터 9월 30일까지 모든 날짜 생성
      const lastActualDateObj = new Date(lastActualDate || todayStr);
      const endOfMonth = new Date(
        lastActualDateObj.getFullYear(),
        lastActualDateObj.getMonth() + 1,
        0
      );

      const allDates = [];
      for (
        let d = new Date(lastActualDateObj);
        d <= endOfMonth;
        d.setDate(d.getDate() + 1)
      ) {
        allDates.push(d.toISOString().split("T")[0]);
      }

      console.log("📅 보간 날짜 생성:", {
        lastActualDate: lastActualDateObj.toISOString().split("T")[0],
        endOfMonth: endOfMonth.toISOString().split("T")[0],
        totalDates: allDates.length,
      });

      const forecastChartData = allDates.map((date, index) => {
        const forecastUsage = mainPanelForecast.days[date];

        // 예측 데이터가 있으면 사용, 없으면 보간
        let usage = 0;
        if (forecastUsage !== undefined) {
          usage = forecastUsage as number;
          console.log(`✅ ${date}: 실제 예측 ${usage.toFixed(2)}kWh`);
        } else {
          // 간단한 보간: 예측 데이터 평균값 사용
          const avgUsage =
            Object.values(mainPanelForecast.days).reduce(
              (sum: number, val: unknown) => sum + (val as number),
              0
            ) / Object.keys(mainPanelForecast.days).length;
          usage = avgUsage;
          console.log(`🔧 ${date}: 보간 ${usage.toFixed(2)}kWh`);
        }

        cumulativeValue += usage;

        return {
          day: (lastActualData?.day || 0) + index + 1,
          date: date,
          actualUsage: null,
          predictedUsage: Math.round(cumulativeValue * 100) / 100,
          isToday: date === todayStr,
        };
      });

      console.log("🔮 예측 차트 데이터 생성 완료:", {
        forecastDataLength: forecastChartData.length,
        sampleData: forecastChartData.slice(0, 3),
        lastActualCumulative: lastCumulativeValue,
        firstPredictedCumulative: forecastChartData[0]?.predictedUsage,
        lastPredictedCumulative:
          forecastChartData[forecastChartData.length - 1]?.predictedUsage,
        filteredOutCount:
          Object.keys(mainPanelForecast.days).length - forecastChartData.length,
        allForecastDates: Object.keys(mainPanelForecast.days).slice(0, 5),
      });

      // 실제 데이터와 예측 데이터 결합
      const combinedData = [...actualData, ...forecastChartData];

      console.log("📊 실제 + 예측 데이터 결합 완료:", {
        totalLength: combinedData.length,
        actualLength: actualData.length,
        forecastLength: forecastChartData.length,
      });

      return combinedData;
    },
    [convertPowerDeltasToMonthlyData]
  );

  // 실제 누적 데이터 생성 - PowerDeltas API 데이터 + 예측 데이터 사용 또는 목업 데이터 폴백
  const monthlyData = useMemo(() => {
    console.log("📊 월별 차트 데이터 생성:", {
      hasData: !!(monthlyPowerDeltasData && monthlyPowerDeltasData.length > 0),
      dataLength: monthlyPowerDeltasData?.length || 0,
      isLoading: monthlyPowerDeltasLoading,
      hasForecastData: !!(
        forecastData &&
        forecastData.data &&
        forecastData.data.length > 0
      ),
      forecastDataLength: forecastData?.data?.length || 0,
    });

    if (monthlyPowerDeltasData && monthlyPowerDeltasData.length > 0) {
      console.log("✅ PowerDeltas API 데이터 사용하여 월별 차트 생성");

      if (forecastData && forecastData.data && forecastData.data.length > 0) {
        console.log("🔮 예측 데이터 포함하여 월별 차트 생성");
        return convertPowerDeltasToMonthlyDataWithForecast(
          monthlyPowerDeltasData,
          forecastData.data
        );
      } else {
        console.log("⚠️ 예측 데이터 없음, 실제 데이터만 사용");
        return convertPowerDeltasToMonthlyData(monthlyPowerDeltasData);
      }
    } else {
      console.log("⚠️ API 데이터 없음, 목업 데이터 사용");
      // API 데이터가 없으면 기존 목업 데이터 사용
      return convertToMonthlyData(
        mockMonthlyReportData as MonthlyReportResponse,
        baseDate
      );
    }
  }, [
    monthlyPowerDeltasData,
    convertPowerDeltasToMonthlyData,
    convertPowerDeltasToMonthlyDataWithForecast,
    forecastData,
    baseDate,
    monthlyPowerDeltasLoading,
  ]);

  const maxUsage = calculateMaxUsage(monthlyData);
  const currentMonthInfo = getCurrentMonthInfo(baseDate);

  // 현재 월 정보 가져오기
  const currentMonth = new Date().getMonth() + 1; // 1-12
  const monthNames = [
    "1월",
    "2월",
    "3월",
    "4월",
    "5월",
    "6월",
    "7월",
    "8월",
    "9월",
    "10월",
    "11월",
    "12월",
  ];
  const currentMonthName = monthNames[currentMonth - 1];

  return (
    <div
      style={{
        width: "360px",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {/* 1. 토글 영역 - 60px 높이, 10px 패딩 */}
      <div
        style={{
          width: "360px",
          height: "60px",
          padding: "10px",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
        }}
      >
        <ToggleSwitch
          leftLabel="기간별"
          rightLabel="기기별"
          activeOption={viewMode}
          onToggle={setViewMode}
        />
      </div>

      {viewMode === "left" ? (
        <div
          className="scrollbar-hide"
          style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          {/* 스크롤바 숨기기 */}
          <style>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
          {/* 2. 파워 유저 카드 영역 - 180px 높이, 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "180px",
              padding: "10px",
              boxSizing: "border-box",
              backgroundColor: "transparent",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              marginBottom: "10px",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                overflow: "hidden",
              }}
            >
              <UsageTitle
                baseDate={baseDate}
                mostUsedDevice={weeklyAnalysis?.mostUsedDevice.name}
              />
            </div>
          </div>

          {/* 3. 캐러셀 피크 데이 영역 - 90px 높이, 좌우 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "90px",
              paddingLeft: "10px",
              paddingRight: "10px",
              backgroundColor: "transparent",
              display: "flex",
            }}
          >
            <UsageButtons
              weeklyAverageHours={stableHouseWeeklyHours}
              mostUsedDay={
                powerDeltasLoading
                  ? "로딩중"
                  : weeklyAnalysis?.peakDay.date
                    ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date)
                    : patternAnalysis.mostUsedDay.day
              }
              mostUsedDevice={
                powerDeltasLoading
                  ? "로딩중"
                  : weeklyAnalysis?.mostUsedDevice.name ||
                    patternAnalysis.mostUsedDevice.deviceName
              }
              peakTime={
                powerDeltasLoading
                  ? "로딩중"
                  : weeklyAnalysis
                    ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour)
                    : "오후"
              }
            />
          </div>

          {/* 3-1. 오후 시간대 이미지 영역 - 280px 높이, 좌우 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "280px",
              paddingLeft: "10px",
              paddingRight: "10px",
              backgroundColor: "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                overflow: "hidden",
              }}
            >
              {/* 배경 이미지 */}
              <img
                src={`/images/${
                  weeklyAnalysis?.primaryUsageHour !== undefined
                    ? getBackgroundImage(weeklyAnalysis.primaryUsageHour)
                    : "afternoon.png"
                }`}
                alt="주 이용 시간대"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />

              {/* 좌측 상단 텍스트 */}
              <div
                style={{
                  position: "absolute",
                  top: "10px",
                  left: "10px",
                  fontSize: "20px",
                  fontFamily: "Paperlogy-4Regular",
                  fontWeight: "400",
                  color: "#ffffff",
                }}
              >
                주 이용 시간
              </div>

              {/* 정중앙 텍스트 */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  fontSize: "36px",
                  fontFamily: "Paperlogy-6SemiBold",
                  fontWeight: "600",
                  color: "#ffffff",
                  textAlign: "center",
                  textShadow:
                    "0.5px 0.5px 0 #000000, -0.5px -0.5px 0 #000000, 0.5px -0.5px 0 #000000, -0.5px 0.5px 0 #000000, 0 0.5px 0 #000000, 0 -0.5px 0 #000000, 0.5px 0 0 #000000, -0.5px 0 0 #000000",
                }}
              >
                {weeklyAnalysis
                  ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour)
                  : "오후 3시"}
              </div>
            </div>
          </div>

          {/* 4. 주간 평균 시간 카드 영역 - 280px 높이, 좌우 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "280px",
              paddingLeft: "10px",
              paddingRight: "10px",
              backgroundColor: "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                overflow: "hidden",
              }}
            >
              <div style={{ borderRadius: "8px", overflow: "hidden", width: "100%", height: "100%" }}>
                <HamsterWheel averageHours={stableHouseWeeklyHours} />
              </div>
            </div>
          </div>

          {/* 5. 피크 데이 달력 영역 - 300px 높이, 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "300px",
              padding: "10px",
              boxSizing: "border-box",
              backgroundColor: "transparent",
              display: "flex",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                overflow: "hidden",
              }}
            >
              <WeeklyCalendar
                peakDay={
                  weeklyAnalysis?.peakDay.date
                    ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date)
                    : patternAnalysis.mostUsedDay.day
                }
              />
            </div>
          </div>

          {/* 6. 그래프 영역 - 315px 높이, 10px 패딩 */}
          <div
            style={{
              width: "360px",
              height: "300px",
              padding: "10px",
              boxSizing: "border-box",
              backgroundColor: "transparent",
              display: "flex",
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                position: "relative",
                borderRadius: "8px",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                overflow: "hidden",
              }}
            >
              <HourlyChart
                data={monthlyData}
                maxUsage={maxUsage}
                monthName={`${currentMonthName} 분석`}
                today={currentMonthInfo.today}
              />
              {/* 예측 데이터 로딩 상태 표시 */}
              {forecastLoading && (
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    backgroundColor: "rgba(255, 255, 255, 0.9)",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#666",
                    fontFamily: "Paperlogy-4Regular",
                    zIndex: 10,
                  }}
                >
                  🔮 예측 데이터 로딩 중...
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 2. 기기 선택 버튼 영역 - 85px 높이, 10px 패딩 (고정) */}
          <div
            style={{
              width: "360px",
              height: "85px",
              padding: "10px",
              boxSizing: "border-box",
              backgroundColor: "transparent",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <AppliancesButtons
              devices={appliances}
              selectedDeviceId={selectedDeviceId || undefined}
              onDeviceSelect={setSelectedDeviceId}
              loading={appliancesLoading}
            />
          </div>

          {/* 스크롤 가능한 컨텐츠 영역 */}
          <div
            className="scrollbar-hide"
            style={{
              flex: 1,
              overflowY: "auto",
              overflowX: "hidden",
              scrollbarWidth: "none",
              msOverflowStyle: "none",
            }}
          >
            {/* 스크롤바 숨기기 */}
            <style>{`
              .scrollbar-hide::-webkit-scrollbar {
                display: none;
              }
              .scrollbar-hide {
                -ms-overflow-style: none;
                scrollbar-width: none;
              }
            `}</style>
            {/* TV 노후화 예상 알림 영역 */}
            {(() => {
              const category = selectedDevice?.category?.toLowerCase() || "";
              return (
                category.includes("tv") ||
                category.includes("텔레비전") ||
                category.includes("television")
              );
            })() && (
              <div style={{ width: "360px", margin: "10px 0" }}>
                <RecommendAlert
                  text="노후화가 예상되는 기기입니다. 기기 추천을 받으시겠습니까?"
                  buttonText="바로 보기"
                  onButtonClick={() => {
                    // TV의 경우 productId=2052로 하드코딩하여 추천 페이지로 이동
                    window.location.href = `/recommend?productId=2052`;
                  }}
                />
              </div>
            )}

            {/* 3. 기기별 종합 분석 텍스트 영역 - 65px 높이, 10px 패딩 */}
            <div
              style={{
                width: "360px",
                height: "65px",
                padding: "10px",
                boxSizing: "border-box",
                backgroundColor: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  fontSize: "24px",
                  fontFamily: "Paperlogy-6SemiBold",
                  fontWeight: "600",
                  color: "#333",
                  textAlign: "left",
                }}
              >
                기기별 종합 분석
              </div>
              {(() => {
                // 기기별 탭에서 정확한 7일간 날짜 범위 계산
                const today = new Date();
                const endDate = new Date(today);
                endDate.setDate(today.getDate() - 1); // 어제까지 (오늘 제외)

                const startDate = new Date(today);
                startDate.setDate(today.getDate() - 7); // 7일 전부터 (총 7일간)

                const formatDate = (date: Date) => {
                  const month = date.getMonth() + 1;
                  const day = date.getDate();
                  return `${month}.${day}`;
                };

                const dateRange = `${formatDate(startDate)} - ${formatDate(endDate)}`;

                return (
                  appliances.length > 0 && (
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#6b7280",
                        fontFamily: "Paperlogy-3Light",
                        fontWeight: "300",
                      }}
                    >
                      기준 {dateRange}
                    </div>
                  )
                );
              })()}
            </div>

            {/* 기기가 없을 때와 있을 때 조건부 렌더링 */}
            {appliances.length === 0 ? (
              <>
                {/* 기기별 종합 분석 - 빈 상태 */}
                <div
                  style={{
                    width: "360px",
                    height: "200px",
                    padding: "10px",
                    boxSizing: "border-box",
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "18px",
                      fontFamily: "Paperlogy-4Regular",
                      fontWeight: "400",
                      color: "#6b7280",
                      textAlign: "center",
                    }}
                  >
                    기기를 등록해주세요.
                  </div>
                </div>

                {/* 개별 기기 분석 텍스트 영역 */}
                <div
                  style={{
                    width: "360px",
                    height: "65px",
                    padding: "10px",
                    boxSizing: "border-box",
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                  }}
                >
                  <div
                    style={{
                      fontSize: "24px",
                      fontFamily: "Paperlogy-6SemiBold",
                      fontWeight: "600",
                      color: "#333",
                      textAlign: "left",
                    }}
                  >
                    개별 기기 분석
                  </div>
                </div>

                {/* 개별 기기 분석 - 빈 상태 */}
                <div
                  style={{
                    width: "360px",
                    height: "200px",
                    padding: "10px",
                    boxSizing: "border-box",
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "18px",
                      fontFamily: "Paperlogy-4Regular",
                      fontWeight: "400",
                      color: "#6b7280",
                      textAlign: "center",
                    }}
                  >
                    기기를 등록해주세요.
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* 4. 기기별 종합 버튼 - 95px 높이, 좌우 10px 패딩 */}
                <div
                  style={{
                    width: "360px",
                    height: "95px",
                    paddingLeft: "10px",
                    paddingRight: "10px",
                    backgroundColor: "transparent",
                    display: "flex",
                  }}
                >
                  <UsageButtons
                    weeklyAverageHours={stableDeviceWeeklyHours}
                    mostUsedDay={(() => {
                      if (selectedDevice && availableDevices.length > 0) {
                        const matchedApiDevice = getApiDeviceByCategory(
                          selectedDevice.category,
                          availableDevices
                        );
                        if (matchedApiDevice) {
                          return calculateDevicePeakDay(
                            matchedApiDevice.deviceId
                          ).day;
                        }
                      }
                      return (
                        deviceWeeklyUsage?.mostUsedDay.day ||
                        devicePatternAnalysis.mostUsedDay.day
                      );
                    })()}
                    mostUsedDevice={selectedDevice?.deviceName || "기기"}
                    efficiency={
                      deviceWeeklyUsage?.efficiency ||
                      devicePatternAnalysis.efficiency
                    }
                    peakTime={
                      deviceWeeklyUsage
                        ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
                        : devicePatternAnalysis.peakTime
                    }
                    isDeviceView={true}
                  />
                </div>

                {/* 4-1. 오후 시간대 이미지 영역 - 280px 높이, 좌우 10px 패딩 */}
                <div
                  style={{
                    width: "360px",
                    height: "280px",
                    paddingLeft: "10px",
                    paddingRight: "10px",
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                      overflow: "hidden",
                    }}
                  >
                    {/* 배경 이미지 */}
                    <img
                      src={`/images/${(() => {
                        const peakHour =
                          deviceWeeklyUsage?.peakHour ??
                          weeklyAnalysis?.primaryUsageHour;
                        return peakHour !== undefined
                          ? getBackgroundImage(peakHour)
                          : "afternoon.png";
                      })()}`}
                      alt="주 이용 시간대"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        borderRadius: "8px",
                      }}
                    />

                    {/* 좌측 상단 텍스트 */}
                    <div
                      style={{
                        position: "absolute",
                        top: "10px",
                        left: "10px",
                        fontSize: "20px",
                        fontFamily: "Paperlogy-4Regular",
                        fontWeight: "400",
                        color: "#ffffff",
                      }}
                    >
                      주 이용 시간
                    </div>

                    {/* 정중앙 텍스트 */}
                    <div
                      style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        fontSize: "36px",
                        fontFamily: "Paperlogy-6SemiBold",
                        fontWeight: "600",
                        color: "#ffffff",
                        textAlign: "center",
                        textShadow:
                          "0.5px 0.5px 0 #000000, -0.5px -0.5px 0 #000000, 0.5px -0.5px 0 #000000, -0.5px 0.5px 0 #000000, 0 0.5px 0 #000000, 0 -0.5px 0 #000000, 0.5px 0 0 #000000, -0.5px 0 0 #000000",
                      }}
                    >
                      {deviceWeeklyUsage
                        ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
                        : weeklyAnalysis
                          ? formatHourToAmPmDetailed(
                              weeklyAnalysis.primaryUsageHour
                            )
                          : "오후 3시"}
                    </div>
                  </div>
                </div>

                {/* 4-2. 기기별 주간 평균 시간 카드 영역 - 280px 높이, 좌우 10px 패딩 */}
                <div
                  style={{
                    width: "360px",
                    height: "280px",
                    paddingLeft: "10px",
                    paddingRight: "10px",
                    backgroundColor: "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                      overflow: "hidden",
                    }}
                  >
                    <HamsterWheel averageHours={stableDeviceWeeklyHours} />
                  </div>
                </div>

                {/* 5. 기기별 종합 차트 - 315px 높이, 10px 패딩 */}
                <div
                  style={{
                    width: "360px",
                    height: "300px",
                    padding: "10px",
                    boxSizing: "border-box",
                    backgroundColor: "transparent",
                    display: "flex",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "8px",
                      boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
                      overflow: "hidden",
                    }}
                  >
                    <ChartTotal
                      chartData={(() => {
                        if (selectedDevice && availableDevices.length > 0) {
                          const matchedApiDevice = getApiDeviceByCategory(
                            selectedDevice.category,
                            availableDevices
                          );
                          if (matchedApiDevice) {
                            return generateDeviceChartData(
                              matchedApiDevice.deviceId
                            ).chartData;
                          }
                        }
                        return (
                          deviceWeeklyUsage?.chartData ||
                          devicePatternAnalysis.chartData
                        );
                      })()}
                      deviceName={selectedDevice?.deviceName || "기기"}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
