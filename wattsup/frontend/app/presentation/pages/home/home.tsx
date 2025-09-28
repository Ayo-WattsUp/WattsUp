import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { PiggyBank, TrendingUpDown, HousePlug, Zap } from "lucide-react";
import HomeCard from "../../components/molecules/HomeCard";
import CardTitle from "../../components/atoms/CardTitle";
import LayoutGrid from "../../components/molecules/LayoutGrid";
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

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 3;
  const [searchParams, setSearchParams] = useSearchParams();

  // 알림 store 사용
  const { addNotification, clearAllNotifications } = useNotificationStore();

  const [realTimePrice, setRealTimePrice] = useState(() => {
    const saved = localStorage.getItem("realTimePrice");
    const today = new Date().toDateString();

    if (saved) {
      const data = JSON.parse(saved);
      // 날짜가 다르면 0으로 초기화
      if (data.date !== today) {
        const resetData = { price: 0, date: today };
        localStorage.setItem("realTimePrice", JSON.stringify(resetData));
        return 0;
      }
      return data.price || 0;
    }

    const initialData = { price: 0, date: today };
    localStorage.setItem("realTimePrice", JSON.stringify(initialData));
    return 0;
  });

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

  // 요금 계산 로직 - useMemo로 의존성 관리
  const calculateEstimatedCost = useMemo(() => {
    const UNIT_PRICE = 120; // 원/kWh (한국 가정용 평균 단가)

    let totalEnergyWh = 0;

    // 모든 기기의 전력량 합계 계산
    Object.values(devicePowerData).forEach((data) => {
      totalEnergyWh += data.energy;
    });

    // TV 전력량 추가
    totalEnergyWh += tvPowerData.energy;

    // Wh를 kWh로 변환하고 요금 계산
    const totalEnergyKwh = totalEnergyWh / 1000;
    const estimatedCost = totalEnergyKwh * UNIT_PRICE; // 소수점까지 정확히 계산

    const deviceCount =
      Object.keys(devicePowerData).length + (tvPowerData.energy > 0 ? 1 : 0);

    return {
      totalEnergyKwh: Math.round(totalEnergyKwh * 100) / 100, // 소수점 둘째 자리까지
      estimatedCost: Math.round(estimatedCost * 100) / 100, // 소수점 둘째 자리까지
      deviceCount,
    };
  }, [devicePowerData, tvPowerData.energy]); // 의존성 배열에 tvPowerData.energy 추가

  // 기기 데이터 구성은 훅에서 제공됨 (getDynamicDeviceData)

  // 캐러셀 터치 이벤트 훅 사용
  const { handleTouchStart, handleTouchMove, handleTouchEnd } =
    useCarouselEvents(setCurrentSlide, totalSlides);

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

  // localStorage storage 이벤트를 통한 탭 간 데이터 동기화
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      // 다른 탭에서 실시간 요금이 업데이트된 경우
      if (e.key === "realTimePrice" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();

          // 오늘 날짜 데이터만 동기화
          if (data.date === today) {
            console.log(
              `💰 다른 탭에서 실시간 요금 업데이트됨: ${data.price}원`
            );
            setRealTimePrice(data.price);
          }
        } catch (error) {
          console.error("❌ 실시간 요금 동기화 오류:", error);
        }
      }

      // 다른 탭에서 기기 상태가 변경된 경우
      if (e.key === "deviceStates" && e.newValue) {
        try {
          const newStates = JSON.parse(e.newValue);
          console.log("🔄 다른 탭에서 기기 상태 업데이트됨:", newStates);
          setDeviceStates(newStates);
        } catch (error) {
          console.error("❌ 기기 상태 동기화 오류:", error);
        }
      }

      // 다른 탭에서 전력 데이터가 업데이트된 경우
      if (e.key === "devicePowerData" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();

          // 오늘 날짜 데이터만 동기화
          if (data.date === today) {
            console.log("⚡ 다른 탭에서 전력 데이터 업데이트됨");
            setDevicePowerData(data.data || {});
          }
        } catch (error) {
          console.error("❌ 전력 데이터 동기화 오류:", error);
        }
      }

      // 다른 탭에서 기준값이 업데이트된 경우
      if (e.key === "deviceEnergyBaseline" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();

          // 오늘 날짜 데이터만 동기화
          if (data.date === today) {
            console.log("📊 다른 탭에서 에너지 기준값 업데이트됨");
            setDeviceEnergyBaseline(data.data || {});
          }
        } catch (error) {
          console.error("❌ 에너지 기준값 동기화 오류:", error);
        }
      }

      // 다른 탭에서 마지막 누적값이 업데이트된 경우
      if (e.key === "deviceLastCumulativeEnergy" && e.newValue) {
        try {
          const newData = JSON.parse(e.newValue);
          console.log("📈 다른 탭에서 마지막 누적값 업데이트됨");
          setDeviceLastCumulativeEnergy(newData);
        } catch (error) {
          console.error("❌ 마지막 누적값 동기화 오류:", error);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Page Visibility API를 이용한 탭 활성화 상태 감지 (수정됨)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log("🙈 탭이 비활성화됨 - 다른 탭에서 SSE 연결 유지");
      } else {
        console.log("👀 탭이 활성화됨 - localStorage에서 최신 데이터 동기화");

        // localStorage에서 최신 데이터 불러와서 동기화
        try {
          const today = new Date().toDateString();

          // 실시간 요금 동기화
          const realTimePriceData = localStorage.getItem("realTimePrice");
          if (realTimePriceData) {
            const data = JSON.parse(realTimePriceData);
            if (data.date === today) {
              setRealTimePrice(data.price || 0);
            }
          }

          // 기기 상태 동기화
          const deviceStatesData = localStorage.getItem("deviceStates");
          if (deviceStatesData) {
            setDeviceStates(JSON.parse(deviceStatesData));
          }

          // 전력 데이터 동기화
          const powerData = localStorage.getItem("devicePowerData");
          if (powerData) {
            const data = JSON.parse(powerData);
            if (data.date === today) {
              setDevicePowerData(data.data || {});
            }
          }

          console.log("✅ 탭 활성화 시 데이터 동기화 완료");
        } catch (error) {
          console.error("❌ 탭 활성화 시 데이터 동기화 오류:", error);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [lastSSEEventTime, sseConnectionStatus]);

  // SSE 연결 관리는 useSSEConnection 훅에서 수행

  // SSE 이벤트 처리 함수 분리
  interface IncomingPowerData {
    energy: number;
    power: number;
  }
  interface IncomingEvent {
    type: "switch" | "powerConsumptionReport" | "power_usage_update" | string;
    eventData?: { stDeviceId?: string };
    value?: string;
    deviceName?: string;
    timestamp?: string;
    powerData?: IncomingPowerData;
    currentPrice?: number;
  }

  const handleSSEEvent = (eventData: IncomingEvent) => {
    // 기기 상태 업데이트 처리
    if (eventData.type === "switch" && eventData.eventData?.stDeviceId) {
      const deviceId = eventData.eventData.stDeviceId;
      const isOn = eventData.value === "on";

      console.log(
        `🔄 기기 상태 변경: ${eventData.deviceName} (${deviceId}) → ${isOn ? "ON" : "OFF"}`
      );

      setDeviceStates((prev) => {
        const newStates = {
          ...prev,
          [deviceId]: isOn,
        };
        localStorage.setItem("deviceStates", JSON.stringify(newStates));
        return newStates;
      });

      // TV인 경우 전력 타이머 제어
      const tvDevice = getTvDevice();
      if (tvDevice && deviceId === tvDevice.stDeviceId) {
        controlTvPowerTimer(isOn);
        console.log(`📺 TV 전력 타이머 ${isOn ? "시작" : "정지"}`);
      }
    }

    // 전력 소비 보고서 처리
    if (
      eventData.type === "powerConsumptionReport" &&
      eventData.eventData?.stDeviceId
    ) {
      const deviceId = eventData.eventData.stDeviceId;
      const powerData = eventData.powerData as IncomingPowerData;

      console.log(
        `⚡ 전력 데이터 업데이트: ${eventData.deviceName} (${deviceId})`
      );
      console.log(
        `   에너지: ${powerData.energy} Wh, 전력: ${powerData.power} W`
      );

      // 마지막 누적값 저장
      setDeviceLastCumulativeEnergy((prev) => {
        const newCumulative = {
          ...prev,
          [deviceId]: powerData.energy,
        };
        localStorage.setItem(
          "deviceLastCumulativeEnergy",
          JSON.stringify(newCumulative)
        );
        return newCumulative;
      });

      // 차이값 계산 및 실시간 요금 업데이트
      setDeviceEnergyBaseline((prevBaseline) => {
        const currentEnergy = powerData.energy;
        const baselineEnergy = prevBaseline[deviceId];

        // 기준값이 없는 경우 - 기준값만 설정하고 요금 계산은 하지 않음
        if (baselineEnergy === undefined) {
          console.log(
            `📊 기기 ${eventData.deviceName} 기준값 설정: ${currentEnergy} Wh`
          );
          console.log(
            `🆕 새로운 기기이거나 전날 누적값이 없어서 현재값을 기준값으로 설정`
          );
          console.log(
            `💰 기준값 설정이므로 요금 계산은 하지 않음 (0원에서 시작)`
          );

          const newBaseline = {
            ...prevBaseline,
            [deviceId]: currentEnergy,
          };

          const today = new Date().toDateString();
          localStorage.setItem(
            "deviceEnergyBaseline",
            JSON.stringify({
              data: newBaseline,
              date: today,
            })
          );

          return newBaseline;
        }

        // 차이값 계산
        const energyDiff = currentEnergy - baselineEnergy;

        if (energyDiff > 0) {
          console.log(
            `📈 기기 ${eventData.deviceName} 에너지 증가: ${energyDiff} Wh`
          );
          console.log(
            `📊 기준값: ${baselineEnergy} Wh → 현재값: ${currentEnergy} Wh`
          );

          const UNIT_PRICE = 120;
          const energyDiffKwh = energyDiff / 1000;
          const costDiff = energyDiffKwh * UNIT_PRICE;

          console.log(`💰 추가 요금: ${costDiff.toFixed(2)}원`);

          // 실시간 요금에 추가
          setRealTimePrice((prevPrice: number) => {
            const newPrice = prevPrice + costDiff;
            console.log(
              `💳 실시간 요금 업데이트: ${prevPrice.toFixed(2)}원 → ${newPrice.toFixed(2)}원`
            );

            const today = new Date().toDateString();
            localStorage.setItem(
              "realTimePrice",
              JSON.stringify({
                price: newPrice,
                date: today,
              })
            );

            return newPrice;
          });

          // 기준값을 현재값으로 업데이트
          const newBaseline = {
            ...prevBaseline,
            [deviceId]: currentEnergy,
          };

          const today = new Date().toDateString();
          localStorage.setItem(
            "deviceEnergyBaseline",
            JSON.stringify({
              data: newBaseline,
              date: today,
            })
          );

          return newBaseline;
        } else if (energyDiff < 0) {
          // 에너지 값이 감소한 경우
          console.log(
            `⚠️ 기기 ${eventData.deviceName} 에너지 값 감소 감지: ${energyDiff} Wh`
          );
          console.log(
            `🔄 기준값을 현재값으로 재설정: ${baselineEnergy} → ${currentEnergy}`
          );

          const newBaseline = {
            ...prevBaseline,
            [deviceId]: currentEnergy,
          };

          const today = new Date().toDateString();
          localStorage.setItem(
            "deviceEnergyBaseline",
            JSON.stringify({
              data: newBaseline,
              date: today,
            })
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
            deviceName: eventData.deviceName || "",
            lastUpdated: eventData.timestamp || "",
          },
        };

        const today = new Date().toDateString();
        localStorage.setItem(
          "devicePowerData",
          JSON.stringify({
            data: newData,
            date: today,
          })
        );

        return newData;
      });
    }

    // 실시간 전력량/금액 업데이트 처리
    if (eventData.type === "power_usage_update") {
      console.log(`💰 실시간 요금 업데이트: ${eventData.currentPrice}원`);
      setRealTimePrice(eventData.currentPrice);

      const today = new Date().toDateString();
      localStorage.setItem(
        "realTimePrice",
        JSON.stringify({
          price: eventData.currentPrice,
          date: today,
        })
      );
    }
  };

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
        style={{ cursor: "grab" }}
      >
        <HomeCard>
          {currentSlide === 0 ? (
            <>
              {/* 첫 번째 카드: 상단 영역 - 높이 95px */}
              <div
                style={{
                  height: "95px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  paddingTop: "10px",
                }}
              >
                {/* CardTitle */}
                <div style={{ position: "relative" }}>
                  <CardTitle
                    icon={cardData[currentSlide].icon}
                    title={
                      Object.keys(devicePowerData).length > 0 ||
                      Object.keys(deviceEnergyBaseline).length > 0 ||
                      realTimePrice > 0
                        ? "실시간 누적 요금"
                        : cardData[currentSlide].title
                    }
                  />
                  {/* SSE 연결 상태 인디케이터 */}
                  <div
                    style={{
                      position: "absolute",
                      top: "0",
                      right: "20px",
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor:
                        sseConnectionStatus === "connected"
                          ? "#10b981"
                          : sseConnectionStatus === "connecting"
                            ? "#f59e0b"
                            : "#ef4444",
                      animation:
                        sseConnectionStatus === "connected" && realTimePrice > 0
                          ? "pulse 2s infinite"
                          : "none",
                    }}
                    title={
                      sseConnectionStatus === "connected"
                        ? "실시간 연결됨"
                        : sseConnectionStatus === "connecting"
                          ? "연결 중..."
                          : "연결 끊어짐"
                    }
                  />
                </div>

                {/* 금액 - API 데이터 사용 */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "flex-end",
                    paddingTop: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "4px",
                    }}
                  >
                    <CountingNumber
                      value={
                        monthlyCost > 0
                          ? monthlyCost + forecastExtraCost
                          : realTimePrice > 0
                            ? realTimePrice
                            : billingData.monthlyExpectedBill
                      }
                      duration={800}
                      formatNumber={(num) => Math.round(num).toString()}
                      style={{
                        fontFamily: "Paperlogy-7Bold, sans-serif",
                        fontSize: "48px",
                        color: "white",
                        lineHeight: "1",
                      }}
                    />
                    <span
                      style={{
                        fontFamily: "Paperlogy-5Medium, sans-serif",
                        fontSize: "24px",
                        color: "white",
                        lineHeight: "1",
                      }}
                    >
                      {billingData.currency}
                    </span>
                  </div>
                </div>
              </div>

              {/* 첫 번째 카드: 하단 영역 - 높이 155px */}
              <div
                style={{
                  height: "155px",
                  padding: "10px",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* 비교 이미지 - API 데이터 사용 */}
                <img
                  src={billingData.comparisonImage}
                  alt="절약 비교 이미지"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                />

                {/* 절약/낭비 메시지 */}
                <span
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    fontFamily: "Paperlogy-5Medium, sans-serif",
                    fontSize: "16px",
                    color: "white",
                    textAlign: "center",
                    zIndex: 10,
                  }}
                >
                  {savingsMessage}
                </span>
              </div>
            </>
          ) : (
            /* 두 번째, 세 번째 카드: 기존 방식 */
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
                  rightText={currentSlide === 1 ? getDateRange() : undefined}
                />
              </div>
              {currentSlide === 1 ? (
                // 두 번째 카드: 사용 패턴 그래프
                <div style={{ flex: 1, marginTop: "10px" }}>
                  <DailyComparisonChart
                    currentMonth={[currentCostInt]}
                    previousMonth={[previousCostDisplay]}
                  />
                </div>
              ) : (
                // 세 번째 카드: 기기별 사용량 도넛 차트

                <DeviceUsageChart
                  applianceUsage={applianceUsage}
                  userDevices={userDevices}
                />
              )}
            </div>
          )}
        </HomeCard>
      </div>

      {/* 캐러셀 인디케이터 영역 - 높이 30px */}
      <div
        style={{
          height: "30px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "4px",
          paddingTop: "10px",
          paddingBottom: "10px",
        }}
      >
        {Array.from({ length: totalSlides }).map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentSlide(index)}
            style={{
              width: "20px",
              height: "4px",
              border: "none",
              backgroundColor: currentSlide === index ? "#000000" : "#d1d5db",
              cursor: "pointer",
              transition: "background-color 0.2s ease",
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
      <div
        style={{
          paddingLeft: "30px",
          paddingRight: "30px",
          height: "300px",
        }}
      >
        {isLoadingDevices ? (
          <div
            style={{
              width: "100%",
              height: "100%",
              position: "relative",
              backgroundImage: "url(/images/room_bg.png)",
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              borderRadius: "10px",
              padding: "5px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {/* <DeviceLoader /> */}
          </div>
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            <LayoutGrid
              deviceData={getDynamicDeviceData()}
              costData={{
                totalEnergyKwh: realTimePrice / 120, // 역계산으로 kWh 구하기
                estimatedCost: realTimePrice,
                deviceCount:
                  Object.keys(devicePowerData).length +
                  (tvPowerData.energy > 0 ? 1 : 0),
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
