import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { PiggyBank, TrendingUpDown, HousePlug, Zap } from "lucide-react";
import HomeCard from "../../components/molecules/HomeCard";
import CardTitle from "../../components/atoms/CardTitle";
import LayoutGrid from "../../components/molecules/LayoutGrid";
import CarouselCardSection from "../../components/organisms/CarouselCardSection";
import ComparisonCardSection from "../../components/organisms/ComparisonCardSection";
import DeviceStatusSection from "../../components/organisms/DeviceStatusSection";
import { homeCardData, dailyUsageData } from "../../../shared/data/mockData";
import {
  useNotificationStore,
  type NotificationItem,
} from "../../stores/notificationStore";
import DailyComparisonChart from "../../components/atoms/DailyComparisonChart";
import DeviceUsageChart from "../../components/molecules/DeviceUsageChart";
import DeviceLoader from "../../components/atoms/LoadingSpinner";
import CountingNumber from "../../components/atoms/CountingNumber";

// API 훅들 import
import { useCurrentUser } from "../../../features/user/application/hooks/useUsers";
import {
  useUserTitle,
  useApplianceUsage,
} from "../../../features/consumption/application/hooks/useUserTitle";
// 예상 요금 API 훅 import
// import { useBillingForecast } from "../../../features/home/application/hooks/useBillingForecast";
import { usePowerDeltas } from "../../../features/home/application/hooks/usePowerDeltas";
import type { PowerDeltaData } from "../../../features/home/domain/PowerDeltas";
// 연결 API import
import { connectionApi } from "../../../features/auth/infrastructure/api/connectionApi";
import { useOAuthHandler } from "../../../features/home/application/hooks/useOAuthHandler";
import { useCarouselEvents } from "../../../features/home/application/hooks/useCarouselEvents";
import { useMonthlyCalculation } from "../../../features/home/application/hooks/useMonthlyCalculation";
import { useComparisonCalculation } from "../../../features/home/application/hooks/useComparisonCalculation";
import { useForecastCalculation } from "../../../features/home/application/hooks/useForecastCalculation";
import { useDeviceManagement } from "../../../features/home/application/hooks/useDeviceManagement";
import { useSSEConnection } from "../../../features/home/application/hooks/useSSEConnection";
import { useDataSynchronization } from "../../../features/home/application/hooks/useDataSynchronization";
import { useRealtimePrice } from "../../../features/home/application/hooks/useRealtimePrice";
import { useCostCalculation } from "../../../features/home/application/hooks/useCostCalculation";

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 3;
  const [searchParams, setSearchParams] = useSearchParams();

  // 알림 store 사용
  const { addNotification, clearAllNotifications } = useNotificationStore();

  const { realTimePrice, setRealTimePrice } = useRealtimePrice();

  // 기기 관리 훅 사용
  const {
    userDevices,
    setUserDevices,
    isLoadingDevices,
    setIsLoadingDevices,
    deviceStates,
    setDeviceStates,
    devicePowerData,
    setDevicePowerData,
    deviceLastCumulativeEnergy,
    setDeviceLastCumulativeEnergy,
    deviceEnergyBaseline,
    setDeviceEnergyBaseline,
    tvPowerData,
    getTvDevice,
    controlTvPowerTimer,
    toggleDevice,
    getDynamicDeviceData,
  } = useDeviceManagement({ addNotification, setRealTimePrice });

  // 토글 함수는 훅에서 제공됨 (toggleDevice)

  const { calculateEstimatedCost } = useCostCalculation({
    devicePowerData,
    tvEnergyWh: tvPowerData.energy,
    unitPrice: 120,
  });

  // 기기 데이터 구성은 훅에서 제공됨 (getDynamicDeviceData)

  // 캐러셀 터치 이벤트 훅 사용
  const { handleTouchStart, handleTouchMove, handleTouchEnd } =
    useCarouselEvents(setCurrentSlide, totalSlides);

  // 자동 슬라이드 기능
  // useEffect(() => {
  //   const interval = setInterval(() => {
  //     setCurrentSlide((prev) => (prev + 1) % totalSlides);
  //   }, 5000);

  //   return () => clearInterval(interval);
  // }, [totalSlides]);

  // OAuth 처리 훅 사용
  const { handleLocationIdConnection } = useOAuthHandler();

  // OAuth 파라미터 처리는 useOAuthHandler에서 수행

  // SSE 재연결을 위한 상태
  // SSE 연결 훅 사용
  const { sseConnectionStatus, lastSSEEventTime } = useSSEConnection(
    {
      onSwitch: (deviceId, isOn) => {
        setDeviceStates((prev) => {
          const newStates = { ...prev, [deviceId]: isOn };
          localStorage.setItem("deviceStates", JSON.stringify(newStates));
          return newStates;
        });
        const tvDevice = getTvDevice();
        if (tvDevice && deviceId === tvDevice.stDeviceId) {
          controlTvPowerTimer(isOn);
        }
      },
      onPowerReport: (deviceId, powerData, meta) => {
        setDeviceLastCumulativeEnergy((prev) => {
          const newCumulative = { ...prev, [deviceId]: powerData.energy };
          localStorage.setItem(
            "deviceLastCumulativeEnergy",
            JSON.stringify(newCumulative)
          );
          return newCumulative;
        });

        setDeviceEnergyBaseline((prevBaseline) => {
          const currentEnergy = powerData.energy;
          const baselineEnergy = prevBaseline[deviceId];
          if (baselineEnergy === undefined) {
            const newBaseline = { ...prevBaseline, [deviceId]: currentEnergy };
            const today = new Date().toDateString();
            localStorage.setItem(
              "deviceEnergyBaseline",
              JSON.stringify({ data: newBaseline, date: today })
            );
            return newBaseline;
          }
          const energyDiff = currentEnergy - baselineEnergy;
          if (energyDiff > 0) {
            const UNIT_PRICE = 120;
            const energyDiffKwh = energyDiff / 1000;
            const costDiff = energyDiffKwh * UNIT_PRICE;
            setRealTimePrice((prevPrice: number) => {
              const newPrice = prevPrice + costDiff;
              const today = new Date().toDateString();
              localStorage.setItem(
                "realTimePrice",
                JSON.stringify({ price: newPrice, date: today })
              );
              return newPrice;
            });
            const newBaseline = { ...prevBaseline, [deviceId]: currentEnergy };
            const today = new Date().toDateString();
            localStorage.setItem(
              "deviceEnergyBaseline",
              JSON.stringify({ data: newBaseline, date: today })
            );
            return newBaseline;
          } else if (energyDiff < 0) {
            const newBaseline = { ...prevBaseline, [deviceId]: currentEnergy };
            const today = new Date().toDateString();
            localStorage.setItem(
              "deviceEnergyBaseline",
              JSON.stringify({ data: newBaseline, date: today })
            );
            return newBaseline;
          }
          return prevBaseline;
        });

        setDevicePowerData((prev) => {
          const newData: Record<
            string,
            {
              energy: number;
              power: number;
              deviceName: string;
              lastUpdated: string;
            }
          > = {
            ...prev,
            [deviceId]: {
              energy: powerData.energy,
              power: powerData.power,
              deviceName: meta.deviceName || "",
              lastUpdated: meta.timestamp || "",
            },
          };
          const today = new Date().toDateString();
          localStorage.setItem(
            "devicePowerData",
            JSON.stringify({ data: newData, date: today })
          );
          return newData;
        });
      },
      onRealtimePrice: (price) => {
        setRealTimePrice(price);
        const today = new Date().toDateString();
        localStorage.setItem(
          "realTimePrice",
          JSON.stringify({ price, date: today })
        );
      },
    },
    { enabled: !import.meta.env.DEV }
  );

  useDataSynchronization({
    setRealTimePrice,
    setDeviceStates,
    setDevicePowerData,
    setDeviceEnergyBaseline,
    setDeviceLastCumulativeEnergy,
    sseConnectionStatus,
    lastSSEEventTime,
  });

  // SSE 연결 관리는 useSSEConnection 훅에서 수행

  // SSE 이벤트 핸들링은 useSSEConnection 훅 콜백에서 수행

  // 직접 SSE 연결 로직은 useSSEConnection 훅으로 이동

  // API 훅들 사용
  const { data: currentUser, error: userError } = useCurrentUser();
  const { data: userTitle } = useUserTitle();
  const { data: applianceUsage } = useApplianceUsage("monthly");

  // 기존 billing forecast 사용 제거
  const billingForecast = null as unknown as undefined;
  const billingError = null as unknown as undefined;

  const { monthlyPowerDeltasRequest, monthlyKwh, monthlyCost } =
    useMonthlyCalculation();

  const { forecastExtraCost } = useForecastCalculation();

  const {
    n1Days,
    n2Days,
    previousKwh,
    previousCost,
    currentCostIntFrom,
    combinedCurrentCostIntFrom,
    previousCostDisplayFrom,
    savingsMessageFrom,
  } = useComparisonCalculation();

  // 이번달도 정수 금액으로 변환해 비교 차트에 전달
  const currentCostInt = useMemo(
    () => currentCostIntFrom(monthlyCost),
    [monthlyCost, currentCostIntFrom]
  );
  // 표시/절약 계산에 사용할 (이번달 + 예측) 정수 금액
  const combinedCurrentCostInt = useMemo(
    () => combinedCurrentCostIntFrom(monthlyCost, forecastExtraCost),
    [monthlyCost, forecastExtraCost, combinedCurrentCostIntFrom]
  );

  // 임시 시연용: 지난달 금액에 12,000원 가산 표시
  const previousCostDisplay = useMemo(
    () => previousCostDisplayFrom(previousCost),
    [previousCost, previousCostDisplayFrom]
  );

  // 절약/낭비 메시지: 지난달-이번달, 데이터 없으면 1,000원 고정
  const savingsMessage = useMemo(
    () => savingsMessageFrom(previousCostDisplay, combinedCurrentCostInt),
    [previousCostDisplay, combinedCurrentCostInt, savingsMessageFrom]
  );

  // 에러 상태 처리
  if (userError) {
    console.warn("User data loading failed, using mock data");
  }

  // 예상 요금 데이터 - currency 등만 목업에서 사용
  const billingData = {
    monthlyExpectedBill: homeCardData.monthlyExpectedBill,
    previousMonthBill: homeCardData.previousMonthBill,
    currency: homeCardData.currency,
    savings: homeCardData.getSavingsInfo(),
    comparisonImage: homeCardData.getComparisonImage(),
  };

  // 사용량 기준으로 상위 2개 기기 선택
  // const getTopUsageDevices = () => {
  // API 데이터가 있으면 사용, 없으면 Mock 데이터 사용
  // const usageData = applianceUsage?.appliances || applianceUsageData;

  // 사용량 기준으로 정렬 (내림차순) - 현재 사용되지 않음
  // const sortedDevices = [...usageData].sort((a, b) => {
  //   const usageA = "usage" in a ? a.usage : a.사용량;
  //   const usageB = "usage" in b ? b.usage : b.사용량;
  //   return usageB - usageA;
  // });

  // 상위 2개 기기 이름 추출 (현재 사용되지 않음)
  // const topDeviceNames = sortedDevices.slice(0, 2).map((device) => device.name);

  // homeDeviceData에서 해당 기기들 찾아서 반환
  // return homeDeviceData.filter((device) =>
  //   topDeviceNames.includes(device.name)
  // );
  // };

  // const pinnedDevices = getTopUsageDevices();

  // 동적 기준 날짜 계산 (이번 달 1일부터 어제까지)
  const getDateRange = () => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1; // 0-based이므로 +1
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const monthString = currentMonth.toString().padStart(2, "0");
    const yesterdayDate = yesterday.getDate().toString().padStart(2, "0");

    return `기준: ${monthString}.01 ~ ${monthString}.${yesterdayDate}`;
  };

  // 사용자 정보 표시 (제거됨)
  const userInfo = null;

  // 현재 월 계산
  const currentMonth = useMemo(() => {
    const today = new Date();
    const month = today.getMonth() + 1; // 0-based이므로 +1
    return `${month}월 예상 요금`;
  }, []);

  const cardData = [
    {
      id: 1,
      icon: <PiggyBank size={22} color="white" />,
      title: currentMonth,
      content: "첫 번째 카드 내용",
    },
    {
      id: 2,
      icon: <TrendingUpDown size={22} color="white" />,
      title: "이전달 비교",
      content: "두 번째 카드 내용",
    },
    {
      id: 3,
      icon: <HousePlug size={22} color="white" />,
      title: "기기 별 사용량",
      content: "세 번째 카드 내용",
    },
  ];

  return (
    <div style={{ padding: "10px 0" }}>
      {/* 사용자 정보 표시 */}
      {userInfo}

      {/* 캐러셀 카드 영역 */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          cursor: "grab",
          width: "100%",
          margin: "0 auto",
          padding: "0",
          boxSizing: "border-box",
        }}
      >
        <HomeCard>
          {currentSlide === 0 ? (
            <CarouselCardSection
              icon={cardData[currentSlide].icon}
              title={
                Object.keys(devicePowerData).length > 0 ||
                Object.keys(deviceEnergyBaseline).length > 0 ||
                realTimePrice > 0
                  ? "월말 예상 요금"
                  : cardData[currentSlide].title
              }
              sseStatus={sseConnectionStatus}
              realTimePrice={realTimePrice}
              monthlyCost={monthlyCost}
              forecastExtraCost={forecastExtraCost}
              comparisonImage={billingData.comparisonImage}
              savingsMessage={savingsMessage}
              currentSlide={currentSlide}
            />
          ) : (
            /* 두 번째, 세 번째 카드: 기존 방식 */
            <>
              {currentSlide === 1 ? (
                <ComparisonCardSection
                  icon={cardData[currentSlide].icon}
                  title={cardData[currentSlide].title}
                  dateRange={getDateRange()}
                  currentCostInt={currentCostInt}
                  previousCostDisplay={previousCostDisplay}
                />
              ) : (
                <div
                  style={{
                    height: "250px",
                    padding: "10px 0",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ paddingLeft: "0", paddingRight: "0" }}>
                    <CardTitle
                      icon={cardData[currentSlide].icon}
                      title={cardData[currentSlide].title}
                    />
                  </div>
                  <DeviceUsageChart
                    applianceUsage={applianceUsage}
                    userDevices={userDevices}
                  />
                </div>
              )}
            </>
          )}
        </HomeCard>
      </div>

      {/* 캐러셀 인디케이터 */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "8px",
          padding: "10px 0",
        }}
      >
        {Array.from({ length: totalSlides }).map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            style={{
              width: "6px",
              height: "11px",
              borderRadius: "50%",
              border: "none",
              backgroundColor:
                index === currentSlide ? "rgb(94, 148, 247)" : "#E5E7EB",
              cursor: "pointer",
              transition: "background-color 0.3s ease",
              transform: "none",
            }}
          />
        ))}
      </div>

      {/* 추가 타이틀 영역 - 높이 58px */}
      <div
        style={{
          height: "58px",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          paddingTop: "10px",
          paddingLeft: "40px",
          paddingRight: "40px",
          paddingBottom: "10px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <div
            style={{
              width: "22px",
              height: "22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Zap size={22} color="black" />
          </div>
          <span
            style={{
              fontFamily: "Paperlogy-6SemiBold, sans-serif",
              fontSize: "24px",
              color: "black",
              lineHeight: "1",
            }}
          >
            내 기기 현황
          </span>
        </div>
      </div>

      {/* 레이아웃 그리드 섹션 */}
      <DeviceStatusSection
        isLoadingDevices={isLoadingDevices}
        deviceData={getDynamicDeviceData()}
        realTimePrice={realTimePrice}
        devicePowerCount={Object.keys(devicePowerData).length}
        tvHasEnergy={tvPowerData.energy > 0}
      />
    </div>
  );
}
