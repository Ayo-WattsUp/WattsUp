import { useState, useEffect, useCallback, useMemo, useRef } from "react";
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
import {
  getMonthlyDays,
  getBackgroundImage,
  formatHourToAmPmDetailed,
  formatDateToDayOfWeek,
} from "../../../shared/utils/patternUtils";
import { useMonthlyDataConverter } from "../../../features/consumption/application/hooks/useMonthlyDataConverter";
import { usePatternAnalysis } from "../../../features/consumption/application/hooks/usePatternAnalysis";

// 유틸 함수는 shared/utils/patternUtils 에서 import

export default function ConsumptionPattern() {
  const {
    convertPowerDeltasToMonthlyData: convMonthly,
    convertPowerDeltasToMonthlyDataWithForecast: convMonthlyForecast,
    buildMonthlyData,
    calculateMaxUsage,
    getCurrentMonthInfo,
  } = useMonthlyDataConverter();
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

  // 패턴 분석 훅 사용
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

  // 상세 시간 포매터는 유틸에서 import 사용

  // 훅이 제공한 값 사용 (로컬 계산 제거)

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

  // baseDate 는 훅이 제공

  // 시간을 오전/오후 형식으로 변환하는 함수 (버튼용 - 간단)
  const formatHourToAmPmSimple = (hour: number): string => {
    if (hour === 0) return "오전";
    if (hour < 12) return "오전";
    return "오후";
  };

  // 요일 변환 유틸은 import 사용

  // 선택된 기기 정보 가져오기
  const selectedDevice = appliances.find(
    (device) => device.deviceId === selectedDeviceId
  );

  // 내 기기 카테고리와 API 기기 이름을 매칭하는 함수
  // 기존 getApiDeviceByCategory 정의 삭제됨 - 훅에서 제공
  // 기존 calculateDevicePattern 정의 삭제됨 - 훅에서 제공

  // 개별 기기 패턴 계산
  // 기존 calculateDevicePattern 정의 삭제됨 - 훅에서 제공

  // 모든 기기에 대해 패턴 계산 (캐시에서 로드) - 한 번만 실행
  // 훅(usePatternAnalysis)이 일괄 로드/계산을 담당하므로 이 블록은 제거합니다.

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
  }, [
    selectedDeviceId,
    availableDevices.length,
    appliances.length,
    getApiDeviceByCategory,
    deviceWeeklyUsage,
    analyzeDevice,
  ]); // 의존성 추가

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
  }, [
    viewMode,
    selectedDeviceId,
    availableDevices.length,
    appliances.length,
    getApiDeviceByCategory,
    analyzeDevice,
  ]); // viewMode 변경 시 실행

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

  // 로컬 변환 함수는 훅으로 이동됨

  // 예측 데이터를 포함한 월별 차트 데이터 생성 함수
  // 로컬 변환 함수는 훅으로 이동됨 (잔여 블록 제거)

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
