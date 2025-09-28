import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ToggleSwitch } from "../../components/atoms";
import PeriodUsageTitle from "../../components/organisms/PeriodUsageTitle";
import PeriodUsageButtons from "../../components/organisms/PeriodUsageButtons";
import DeviceUsageButtons from "../../components/organisms/DeviceUsageButtons";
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
import WeeklyCalendarBlock from "../../components/organisms/WeeklyCalendarBlock";
import HamsterWheelCard from "../../components/organisms/HamsterWheelCard";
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
import { ForecastAnalyzer } from "../../../features/home/application/services/ForecastAnalyzer";
import { filterLast7DaysData } from "../../../shared/utils/dateUtils";
import {
  getMonthlyDays,
  getBackgroundImage,
  formatHourToAmPmDetailed,
  formatDateToDayOfWeek,
} from "../../../shared/utils/patternUtils";
import { useMonthlyDataConverter } from "../../../features/consumption/application/hooks/useMonthlyDataConverter";
import { usePatternAnalysis } from "../../../features/consumption/application/hooks/usePatternAnalysis";
import { usePatternUIState } from "../../../features/consumption/application/hooks/usePatternUIState";
import { useConsumptionDataFetcher } from "../../../features/consumption/application/hooks/useConsumptionDataFetcher";
import { useDeviceSelectionManager } from "../../../features/consumption/application/hooks/useDeviceSelectionManager";
import BackgroundHero from "../../components/organisms/BackgroundHero";
import PeriodHourlyChartBlock from "../../components/organisms/PeriodHourlyChartBlock";
import DeviceChartTotalBlock from "../../components/organisms/DeviceChartTotalBlock";
import AppliancesButtonsBlock from "../../components/organisms/AppliancesButtonsBlock";
import RecommendAlertContainer from "../../components/organisms/RecommendAlertContainer";
import DeviceAnalysisHeader from "../../components/organisms/DeviceAnalysisHeader";
import {
  DeviceListEmpty,
  DeviceAnalysisEmptyTitle,
  DeviceAnalysisEmptyBody,
} from "../../components/organisms/EmptyStateBlocks";
import ToggleSwitchHeader from "../../components/organisms/ToggleSwitchHeader";
import PeriodBasedView from "../../components/organisms/PeriodBasedView";
import DeviceBasedView from "../../components/organisms/DeviceBasedView";

// 유틸 함수는 shared/utils/patternUtils 에서 import

export default function ConsumptionPattern() {
  const {
    convertPowerDeltasToMonthlyData: convMonthly,
    convertPowerDeltasToMonthlyDataWithForecast: convMonthlyForecast,
    buildMonthlyData,
    calculateMaxUsage,
    getCurrentMonthInfo,
  } = useMonthlyDataConverter();

  // API 요청/데이터는 훅으로 분리 관리
  const {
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
  } = useConsumptionDataFetcher({ houseId: "H019" });

  // UI 상태는 훅으로 분리 관리
  const { viewMode, setViewMode, selectedDeviceId, setSelectedDeviceId } =
    usePatternUIState({
      appliancesCount: appliances?.length ?? 0,
      appliances: appliances ?? [],
    });

  // 패턴 분석 훅 사용 (getApiDeviceByCategory를 먼저 확보)
  const {
    baseDate,
    patternAnalysis,
    devicePatternAnalysis,
    stableHouseWeeklyHours,
    stableDeviceWeeklyHours,
    getApiDeviceByCategory,
    calculateDevicePattern,
  } = usePatternAnalysis({
    selectedDeviceId,
    weeklyAnalysis: weeklyAnalysis || undefined,
    deviceWeeklyUsage: deviceWeeklyUsage || undefined,
    houseWeeklyUsage: houseWeeklyUsage || undefined,
    availableDevices,
    appliances,
    analyzeDevice,
  });

  // 선택 기기 분석 트리거/매칭 관리 분리
  const { selectedDevice, matchedApiDevice } = useDeviceSelectionManager({
    selectedDeviceId,
    appliances,
    availableDevices,
    getApiDeviceByCategory,
    deviceWeeklyUsage: deviceWeeklyUsage || undefined,
    analyzeDevice,
    viewMode,
  });

  // 상세 시간 포매터는 유틸에서 import 사용

  // 오늘 날짜 기준 전날 계산 (한국 시간)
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

  // 실제 누적 데이터 생성 - PowerDeltas API 데이터 + 예측 데이터 사용 또는 목업 데이터 폴백
  const monthlyData = useMemo(
    () =>
      buildMonthlyData(
        monthlyPowerDeltasData,
        forecastData,
        baseDate,
        monthlyPowerDeltasLoading,
        mockMonthlyReportData as MonthlyReportResponse
      ),
    [
      monthlyPowerDeltasData,
      forecastData,
      baseDate,
      monthlyPowerDeltasLoading,
      buildMonthlyData,
    ]
  );

  const maxUsage = calculateMaxUsage(monthlyData);
  const currentMonthInfo = getCurrentMonthInfo(baseDate);
  const currentMonth = new Date().getMonth() + 1;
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

  type DeviceWeeklyUsageLite = {
    mostUsedDay?: { day?: string };
    efficiency?: string | number;
    peakHour?: number;
  };
  type DevicePatternLite = {
    mostUsedDay: { day: string };
    efficiency: string | number;
    peakTime: string;
  };

  const deviceWeeklyUsageLite = useMemo<
    DeviceWeeklyUsageLite | undefined
  >(() => {
    if (!deviceWeeklyUsage) return undefined;
    return {
      mostUsedDay: { day: deviceWeeklyUsage.mostUsedDay.day },
      efficiency: deviceWeeklyUsage.efficiency,
      peakHour: deviceWeeklyUsage.peakHour,
    };
  }, [deviceWeeklyUsage]);

  const devicePatternLite = useMemo<DevicePatternLite>(() => {
    return {
      mostUsedDay: devicePatternAnalysis.mostUsedDay,
      efficiency: devicePatternAnalysis.efficiency,
      peakTime: devicePatternAnalysis.peakTime,
    };
  }, [devicePatternAnalysis]);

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
      <ToggleSwitchHeader viewMode={viewMode} setViewMode={setViewMode} />

      {viewMode === "left" ? (
        <PeriodBasedView
          baseDate={baseDate}
          weeklyAnalysis={weeklyAnalysis}
          patternMostUsedDay={patternAnalysis.mostUsedDay.day}
          patternMostUsedDevice={patternAnalysis.mostUsedDevice.deviceName}
          stableHouseWeeklyHours={stableHouseWeeklyHours}
          formatDateToDayOfWeek={formatDateToDayOfWeek}
          formatHourToAmPmDetailed={formatHourToAmPmDetailed}
          getBackgroundImage={getBackgroundImage}
          monthlyData={monthlyData}
          maxUsage={maxUsage}
          currentMonthName={currentMonthName}
          currentMonthInfo={currentMonthInfo}
          forecastLoading={forecastLoading}
          powerDeltasLoading={powerDeltasLoading}
        />
      ) : (
        <DeviceBasedView
          appliances={appliances}
          appliancesLoading={appliancesLoading}
          selectedDeviceId={selectedDeviceId}
          setSelectedDeviceId={setSelectedDeviceId}
          selectedDevice={selectedDevice}
          availableDevices={availableDevices}
          getApiDeviceByCategory={getApiDeviceByCategory}
          deviceWeeklyUsageLite={deviceWeeklyUsageLite}
          devicePatternLite={devicePatternLite}
          formatHourToAmPmDetailed={formatHourToAmPmDetailed}
          calculateDevicePeakDay={calculateDevicePeakDay}
          generateDeviceChartData={generateDeviceChartData}
          deviceWeeklyUsage={deviceWeeklyUsage}
          weeklyAnalysis={weeklyAnalysis}
          stableDeviceWeeklyHours={stableDeviceWeeklyHours}
          formatDateToDayOfWeek={formatDateToDayOfWeek}
        />
      )}
    </div>
  );
}
