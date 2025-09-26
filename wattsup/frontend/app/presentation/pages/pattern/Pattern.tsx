import { useState, useEffect, useCallback } from "react";
import { ToggleSwitch } from "../../components/atoms";
import UsageTitle from "../../components/molecules/UsageTitle";
import UsageButtons from "../../components/molecules/UsageButtons";
import HourlyChart from "../../components/molecules/HourlyChart";
import AppliancesButtons from "../../components/molecules/AppliancesButtons";
import ChartTotal from "../../components/molecules/ChartTotal";
import CardList from "../../components/organisms/CardList";
import DeviceAnalysisCards from "../../components/molecules/DeviceAnalysisCards";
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
import { useAppliances } from "../../../features/appliances/application/hooks/useAppliances";
import { usePowerDeltas } from "../../../features/home/application/hooks/usePowerDeltas";
import { useOperations } from "../../../features/home/application/hooks/useOperations";
// import { useConsumptionReport } from "../../../features/reports/application/hooks/useReports";

export default function ConsumptionPattern() {
  // 토글 스위치 상태 관리
  const [viewMode, setViewMode] = useState<"left" | "right">("left");

  // 기기 선택 상태 관리 (deviceId로 변경)
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null);


  // 기기 데이터 가져오기
  const {
    appliances,
    loading: appliancesLoading,
    fetchAppliances,
  } = useAppliances();

  // Power Deltas 데이터 가져오기 (8일 데이터로 요청)
  const {
    weeklyAnalysis,
    isLoading: powerDeltasLoading,
    error: powerDeltasError,
  } = usePowerDeltas({ days: 8 });

  // Operations 데이터 가져오기 (주간 평균 시간용)
  const {
    houseWeeklyUsage,
    deviceWeeklyUsage,
    isLoading: operationsLoading,
    analyzeDevice,
  } = useOperations({ days: 8 });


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
  const [devicePatternAnalysisMap, setDevicePatternAnalysisMap] = useState<Map<number, {
    weeklyAverageHours: number;
    mostUsedDay: { day: string; usage: number };
    efficiency: string;
    peakTime: string;
    chartData: { day: string; usage: number }[];
    dateRange: string;
  }>>(new Map());

  // 현재 선택된 기기의 패턴 분석 데이터
  const devicePatternAnalysis = selectedDeviceId
    ? devicePatternAnalysisMap.get(selectedDeviceId) || {
        weeklyAverageHours: 0,
        mostUsedDay: { day: "", usage: 0 },
        efficiency: "보통",
        peakTime: "오후",
        chartData: [] as { day: string; usage: number }[],
        dateRange: "",
      }
    : {
        weeklyAverageHours: 0,
        mostUsedDay: { day: "", usage: 0 },
        efficiency: "보통",
        peakTime: "오후",
        chartData: [] as { day: string; usage: number }[],
        dateRange: "",
      };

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

  // 시간을 오전/오후 형식으로 변환하는 함수 (카드용 - 상세)
  const formatHourToAmPmDetailed = (hour: number): string => {
    if (hour === 0) return "오전 12시";
    if (hour < 12) return `오전 ${hour}시`;
    if (hour === 12) return "오후 12시";
    return `오후 ${hour - 12}시`;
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

  // 카테고리를 실제 기기명으로 매핑 (기존 로직 유지)
  const getDeviceNameByCategory = (category: string): string => {
    const deviceMap: { [key: string]: string } = {
      냉장고: "LG 디오스 냉장고",
      에어컨: "삼성 무풍에어컨",
      세탁기: "삼성 세탁기",
      TV: "LG 스마트TV",
    };
    return deviceMap[category] || deviceMap["냉장고"];
  };

  // 개별 기기 패턴 계산
  const calculateDevicePattern = useCallback(
    (deviceId: number | null) => {
      if (!deviceId) return;

      const device = appliances.find(d => d.deviceId === deviceId);
      if (!device) return;

      const category = device.category;

      // 캐시 확인
      if (PatternCacheManager.hasDevicePatternCache(category)) {
        const cachedDevicePattern =
          PatternCacheManager.getCachedDevicePattern(category);
        if (cachedDevicePattern) {
          console.log(`📱 ${category} 패턴: 캐시에서 로드`);
          // Map에 기기별로 저장
          setDevicePatternAnalysisMap(prev => {
            const newMap = new Map(prev);
            newMap.set(deviceId, cachedDevicePattern);
            return newMap;
          });
          return;
        }
      }

      console.log(`🔄 ${category} 패턴: 새로 계산`);

      // 실제 기기명을 mock 데이터의 기기명으로 매핑
      const getMockDeviceName = (category: string) => {
        switch (category.toLowerCase()) {
          case 'airconditioner':
          case 'air_conditioner':
          case '에어컨':
            return "삼성 무풍에어컨";
          case 'refrigerator':
          case '냉장고':
            return "LG 디오스 냉장고";
          case 'washing_machine':
          case 'washingmachine':
          case '세탁기':
            return "삼성 세탁기";
          case 'tv':
          case 'television':
            return "LG 스마트TV";
          case 'dryer':
          case '건조기':
            return "삼성 세탁기"; // 건조기는 세탁기와 유사한 패턴
          default:
            return "삼성 무풍에어컨"; // 기본값
        }
      };

      const mockDeviceName = getMockDeviceName(category);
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
      const efficiency = calculateDeviceEfficiency(data, mockDeviceName, baseDate);

      // 차트 데이터 생성 (전주 월~일)
      const { chartData, dateRange } = convertDeviceDataForChart(
        data,
        mockDeviceName,
        baseDate
      );

      // 주 이용 시간은 임시로 고정값 사용 (API 연결 후 계산 로직 추가 예정)
      const peakTime = "오후";

      const calculatedDevicePattern = {
        weeklyAverageHours,
        mostUsedDay,
        efficiency,
        peakTime,
        chartData,
        dateRange,
      };

      // Map에 기기별로 저장
      setDevicePatternAnalysisMap(prev => {
        const newMap = new Map(prev);
        newMap.set(deviceId, calculatedDevicePattern);
        return newMap;
      });

      // 계산 결과 캐시에 저장
      PatternCacheManager.saveDevicePattern(category, calculatedDevicePattern);
    },
    [appliances, baseDate]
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
          console.log('🔄 모든 기기의 개별 패턴 미리 계산 시작');
          appliances.forEach((device) => {
            const category = device.category;

            // 이미 캐시에 있으면 스킵
            if (PatternCacheManager.hasDevicePatternCache(category)) {
              return;
            }

            // 실제 기기명을 mock 데이터의 기기명으로 매핑
            const getMockDeviceName = (category: string) => {
              switch (category.toLowerCase()) {
                case 'airconditioner':
                case 'air_conditioner':
                case '에어컨':
                  return "삼성 무풍에어컨";
                case 'refrigerator':
                case '냉장고':
                  return "LG 디오스 냉장고";
                case 'washing_machine':
                case 'washingmachine':
                case '세탁기':
                  return "삼성 세탁기";
                case 'tv':
                case 'television':
                  return "LG 스마트TV";
                case 'dryer':
                case '건조기':
                  return "삼성 세탁기"; // 건조기는 세탁기와 유사한 패턴
                default:
                  return "삼성 무풍에어컨"; // 기본값
              }
            };

            const mockDeviceName = getMockDeviceName(category);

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
            const efficiency = calculateDeviceEfficiency(data, mockDeviceName, baseDate);
            const { chartData, dateRange } = convertDeviceDataForChart(
              data,
              mockDeviceName,
              baseDate
            );

            const calculatedDevicePattern = {
              weeklyAverageHours,
              mostUsedDay,
              efficiency,
              peakTime: "오후",
              chartData,
              dateRange,
            };

            // 캐시에 저장
            PatternCacheManager.saveDevicePattern(category, calculatedDevicePattern);
            console.log(`💾 ${category} 패턴 캐시에 저장 완료`);
          });
          console.log('✅ 모든 기기의 개별 패턴 캐시 저장 완료');
        }
      } catch (error) {
        console.error("패턴 데이터 로딩 실패:", error);
      }
    };

    fetchPatternData();
  }, [baseDate]);

  // 모든 기기에 대해 패턴 계산 (캐시에서 로드)
  useEffect(() => {
    if (appliances.length > 0) {
      appliances.forEach(device => {
        const category = device.category;

        // 캐시에서 데이터 로드
        if (PatternCacheManager.hasDevicePatternCache(category)) {
          const cachedDevicePattern = PatternCacheManager.getCachedDevicePattern(category);
          if (cachedDevicePattern) {
            console.log(`📱 ${category} 패턴: 캐시에서 로드`);
            // Map에 기기별로 저장
            setDevicePatternAnalysisMap(prev => {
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
    }
  }, [appliances, calculateDevicePattern]);

  // 기기 선택 변경 시 추가 분석 (API 호출 등)
  useEffect(() => {
    if (!selectedDeviceId) return;

    // API 분석 실행
    analyzeDevice(selectedDeviceId.toString());
  }, [selectedDeviceId, analyzeDevice]);

  // 첫 번째 기기를 기본 선택으로 설정
  useEffect(() => {
    if (appliances.length > 0 && !selectedDeviceId) {
      setSelectedDeviceId(appliances[0].deviceId);
    }
  }, [appliances, selectedDeviceId]);

  // 실제 누적 데이터 생성
  const monthlyData = convertToMonthlyData(
    mockMonthlyReportData as MonthlyReportResponse,
    baseDate
  );
  const maxUsage = calculateMaxUsage(monthlyData);
  const currentMonthInfo = getCurrentMonthInfo(baseDate);

  return (
    <div
      style={{
        width: "360px",
        display: "flex",
        flexDirection: "column",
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
        <>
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
            <div style={{ width: "100%", height: "100%" }}>
              <UsageTitle baseDate={baseDate} />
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
              weeklyAverageHours={operationsLoading || powerDeltasLoading ? 0 : (houseWeeklyUsage?.weeklyAverageHours || patternAnalysis.weeklyAverageHours)}
              mostUsedDay={powerDeltasLoading ? "로딩중" : (weeklyAnalysis?.peakDay.date ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date) : patternAnalysis.mostUsedDay.day)}
              mostUsedDevice={powerDeltasLoading ? "로딩중" : (weeklyAnalysis?.mostUsedDevice.name || patternAnalysis.mostUsedDevice.deviceName)}
              peakTime={powerDeltasLoading ? "로딩중" : (weeklyAnalysis ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour) : "오후")}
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
              }}
            >
              {/* 배경 이미지 */}
              <img
                src="/images/afternoon.png"
                alt="오후 시간대"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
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

              {/* 하단 중앙 텍스트 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "40px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  fontSize: "36px",
                  fontFamily: "Paperlogy-6SemiBold",
                  fontWeight: "600",
                  color: "#333",
                  textAlign: "center",
                }}
              >
                {weeklyAnalysis ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour) : "오후 3시"}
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
            <div style={{ width: "100%", height: "100%" }}>
              <HamsterWheel averageHours={houseWeeklyUsage?.weeklyAverageHours || patternAnalysis.weeklyAverageHours} />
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
            <div style={{ width: "100%", height: "100%" }}>
              <WeeklyCalendar peakDay={weeklyAnalysis?.peakDay.date ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date) : patternAnalysis.mostUsedDay.day} />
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
            <div style={{ width: "100%", height: "100%" }}>
              <HourlyChart
                data={monthlyData}
                maxUsage={maxUsage}
                monthName={currentMonthInfo.monthName}
                today={currentMonthInfo.today}
              />
            </div>
          </div>
        </>
      ) : (
        <>
          {/* 2. 기기 선택 버튼 영역 - 85px 높이, 10px 패딩 */}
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
            }}
          >
            <AppliancesButtons
              devices={appliances}
              selectedDeviceId={selectedDeviceId || undefined}
              onDeviceSelect={setSelectedDeviceId}
              loading={appliancesLoading}
            />
          </div>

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
            {devicePatternAnalysis.dateRange && appliances.length > 0 && (
              <div
                style={{
                  fontSize: "12px",
                  color: "#6b7280",
                  fontFamily: "Paperlogy-3Light",
                  fontWeight: "300",
                }}
              >
                기준 {devicePatternAnalysis.dateRange}
              </div>
            )}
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
                  weeklyAverageHours={devicePatternAnalysis.weeklyAverageHours}
                  mostUsedDay={devicePatternAnalysis.mostUsedDay.day}
                  mostUsedDevice={selectedDevice?.deviceName || "기기"}
                  efficiency={devicePatternAnalysis.efficiency}
                  peakTime={devicePatternAnalysis.peakTime}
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
                  }}
                >
                  {/* 배경 이미지 */}
                  <img
                    src="/images/afternoon.png"
                    alt="오후 시간대"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "contain",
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

                  {/* 하단 중앙 텍스트 */}
                  <div
                    style={{
                      position: "absolute",
                      bottom: "40px",
                      left: "50%",
                      transform: "translateX(-50%)",
                      fontSize: "36px",
                      fontFamily: "Paperlogy-6SemiBold",
                      fontWeight: "600",
                      color: "#333",
                      textAlign: "center",
                    }}
                  >
                    {weeklyAnalysis ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour) : "오후 3시"}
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
                <div style={{ width: "100%", height: "100%" }}>
                  <HamsterWheel
                    averageHours={operationsLoading || powerDeltasLoading ? 0 : (deviceWeeklyUsage?.weeklyAverageHours || devicePatternAnalysis.weeklyAverageHours)}
                  />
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
                <ChartTotal
                  chartData={devicePatternAnalysis.chartData}
                  deviceName={selectedDevice?.deviceName || "기기"}
                />
              </div>

              {/* 3. 개별 기기 분석 텍스트 영역 - 65px 높이, 10px 패딩 */}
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

              {/* 6. 개별 기기 분석 카드 리스트 영역 */}
              <DeviceAnalysisCards
                devices={appliances
                  .filter(
                    (device) => device.category === selectedDevice?.category
                  )
                  .map((device) => ({
                    deviceId: device.deviceId,
                    deviceName: device.deviceName,
                    category: device.category,
                    hasAlert: Math.random() > 0.5, // 임시로 랜덤 알림 상태
                  }))}
                devicePatternDataMap={devicePatternAnalysisMap}
                onDeviceClick={(deviceId, deviceName) => {
                  console.log(`${deviceName} 클릭 (ID: ${deviceId})`);
                }}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
