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
              <PeriodUsageTitle
                baseDate={baseDate}
                weeklyAnalysis={weeklyAnalysis}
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
            {powerDeltasLoading ? (
              <UsageButtons
                weeklyAverageHours={stableHouseWeeklyHours}
                mostUsedDay={"로딩중"}
                mostUsedDevice={"로딩중"}
                peakTime={"로딩중"}
              />
            ) : (
              <PeriodUsageButtons
                stableHouseWeeklyHours={stableHouseWeeklyHours}
                weeklyAnalysis={weeklyAnalysis}
                patternMostUsedDay={patternAnalysis.mostUsedDay.day}
                patternMostUsedDevice={
                  patternAnalysis.mostUsedDevice.deviceName
                }
                formatDateToDayOfWeek={formatDateToDayOfWeek}
                formatHourToAmPmDetailed={formatHourToAmPmDetailed}
              />
            )}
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
              <div
                style={{
                  borderRadius: "8px",
                  overflow: "hidden",
                  width: "100%",
                  height: "100%",
                }}
              >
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
                  <DeviceUsageButtons
                    stableDeviceWeeklyHours={stableDeviceWeeklyHours}
                    selectedDevice={selectedDevice}
                    availableDevices={availableDevices}
                    getApiDeviceByCategory={getApiDeviceByCategory}
                    deviceWeeklyUsage={deviceWeeklyUsageLite}
                    devicePatternAnalysis={devicePatternLite}
                    formatHourToAmPmDetailed={formatHourToAmPmDetailed}
                    calculateDevicePeakDay={calculateDevicePeakDay}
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
