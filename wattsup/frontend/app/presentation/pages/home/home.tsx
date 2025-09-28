import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { PiggyBank, TrendingUpDown, HousePlug, Zap } from "lucide-react";
import HomeCard from "../../components/molecules/HomeCard";
import CardTitle from "../../components/atoms/CardTitle";
import LayoutGrid from "../../components/molecules/LayoutGrid";
import {
  homeCardData,
  dailyUsageData,
  type NotificationItem,
} from "../../../shared/data/mockData";
import { useNotificationStore } from "../../stores/notificationStore";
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

export default function Home() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = 3;
  const [searchParams, setSearchParams] = useSearchParams();

  // 알림 store 사용
  const { addNotification, clearAllNotifications } = useNotificationStore();

  // 알림 중복 방지를 위한 상태
  const [notificationsInitialized, setNotificationsInitialized] =
    useState(false);

  // 사용자 기기 목록 상태
  const [userDevices, setUserDevices] = useState<any[]>(() => {
    // localStorage에서 기기 목록 복원
    const savedDevices = localStorage.getItem("userDevices");
    return savedDevices ? JSON.parse(savedDevices) : [];
  });
  const [isLoadingDevices, setIsLoadingDevices] = useState(true);

  // SSE 관련 상태 - stDeviceId 기반으로 변경, localStorage에서 복원
  const [deviceStates, setDeviceStates] = useState<Record<string, boolean>>(
    () => {
      const savedStates = localStorage.getItem("deviceStates");
      return savedStates ? JSON.parse(savedStates) : {};
    }
  );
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

  // 전력량 데이터 관리 상태
  const [devicePowerData, setDevicePowerData] = useState<
    Record<
      string,
      {
        energy: number; // Wh 단위
        power: number; // W 단위
        deviceName: string;
        lastUpdated: string;
      }
    >
  >(() => {
    const saved = localStorage.getItem("devicePowerData");
    const today = new Date().toDateString();

    if (saved) {
      const data = JSON.parse(saved);
      // 저장된 데이터가 오늘 날짜가 아니면 초기화
      if (data.date !== today) {
        const resetData = { data: {}, date: today };
        localStorage.setItem("devicePowerData", JSON.stringify(resetData));
        return {};
      }
      return data.data || {};
    }

    const initialData = { data: {}, date: today };
    localStorage.setItem("devicePowerData", JSON.stringify(initialData));
    return {};
  });

  // 기기별 마지막 누적값 영구 저장 (날짜 변경시에도 유지됨)
  const [deviceLastCumulativeEnergy, setDeviceLastCumulativeEnergy] = useState<
    Record<string, number>
  >(() => {
    const saved = localStorage.getItem("deviceLastCumulativeEnergy");
    return saved ? JSON.parse(saved) : {};
  });

  // 기기별 에너지 기준값(baseline) 저장 상태 - 차이값 계산용
  const [deviceEnergyBaseline, setDeviceEnergyBaseline] = useState<
    Record<string, number>
  >(() => {
    const saved = localStorage.getItem("deviceEnergyBaseline");
    const lastCumulativeSaved = localStorage.getItem(
      "deviceLastCumulativeEnergy"
    );
    const today = new Date().toDateString();

    if (saved) {
      const data = JSON.parse(saved);
      // 저장된 데이터가 오늘 날짜가 아니면, 어제 마지막값을 오늘 기준값으로 설정
      if (data.date !== today) {
        const lastCumulative = lastCumulativeSaved
          ? JSON.parse(lastCumulativeSaved)
          : {};

        console.log("📅 날짜 변경 감지 - 어제 마지막값을 오늘 기준값으로 설정");
        console.log("📊 어제 마지막 누적값:", lastCumulative);

        const resetData = { data: lastCumulative, date: today };
        localStorage.setItem("deviceEnergyBaseline", JSON.stringify(resetData));
        return lastCumulative;
      }
      return data.data || {};
    }

    // 초기 데이터 생성시에도 마지막 누적값 확인
    const lastCumulative = lastCumulativeSaved
      ? JSON.parse(lastCumulativeSaved)
      : {};
    const initialData = { data: lastCumulative, date: today };
    localStorage.setItem("deviceEnergyBaseline", JSON.stringify(initialData));
    return lastCumulative;
  });

  // TV 전력 계산을 위한 상태
  interface TvPowerData {
    energy: number;
    date: string;
    isRunning: boolean;
    startTime: number | null;
  }

  const [tvPowerData, setTvPowerData] = useState<TvPowerData>(() => {
    const saved = localStorage.getItem("tvPowerData");
    const today = new Date().toDateString();

    if (saved) {
      const data = JSON.parse(saved);
      // 날짜가 다르면 초기화
      if (data.date !== today) {
        const resetData = {
          energy: 0,
          date: today,
          isRunning: false,
          startTime: null,
        };
        localStorage.setItem("tvPowerData", JSON.stringify(resetData));
        return resetData;
      }
      return data;
    }

    const initialData = {
      energy: 0,
      date: today,
      isRunning: false,
      startTime: null,
    };
    localStorage.setItem("tvPowerData", JSON.stringify(initialData));
    return initialData;
  });

  // TV 기기 찾기 함수
  const getTvDevice = () => {
    return userDevices.find((device) => device.category === "Television");
  };

  // 구매 연도가 없는 기기를 체크하고 알림 추가하는 함수 (한 번만 실행)
  const checkAndAddDeviceYearNotification = (devices: any[]) => {
    // 이미 알림을 추가했는지 확인
    const notificationKey = "deviceYearNotificationAdded";
    const isAlreadyAdded = localStorage.getItem(notificationKey);

    console.log("🔍 구매 연도 알림 체크:", {
      isAlreadyAdded,
      devicesCount: devices.length,
    });

    if (isAlreadyAdded) {
      console.log("⏭️ 구매 연도 알림 이미 추가됨, 스킵");
      return; // 이미 추가했으면 스킵
    }

    const devicesWithoutYear = devices.filter((device) => !device.releaseYear);

    if (devicesWithoutYear.length > 0) {
      const deviceNames = devicesWithoutYear
        .map((device) => device.deviceName)
        .join(", ");

      console.log("📢 구매 연도 알림 추가:", deviceNames);

      // 새로운 알림 스토어 형식으로 알림 추가
      addNotification({
        type: "warning",
        title: "기기 정보 입력 필요",
        message: `다음 기기의 구매 연도를 입력해주세요: ${deviceNames}`,
      });

      // 알림 추가 완료 표시
      localStorage.setItem(notificationKey, "true");
      console.log("✅ 구매 연도 알림 추가 완료");
    } else {
      console.log("❌ 구매 연도가 없는 기기 없음");
    }
  };

  // 기기 노후화 체크 및 알림 추가 함수
  const checkDeviceAging = (devices: any[]) => {
    // 이미 노후화 알림을 추가했는지 확인
    const notificationKey = "deviceAgingNotificationAdded";
    const isAlreadyAdded = localStorage.getItem(notificationKey);

    console.log("🔍 기기 노후화 알림 체크:", {
      isAlreadyAdded,
      devicesCount: devices.length,
    });

    if (isAlreadyAdded) {
      console.log("⏭️ TV 노후화 알림 이미 추가됨, 스킵");
      return; // 이미 추가했으면 스킵
    }

    console.log("🔍 기기 노후화 체크 시작:", devices);

    const currentYear = new Date().getFullYear();
    const agingDevices = devices.filter((device) => {
      console.log(
        `🔍 기기 체크: ${device.deviceName} (${device.category}), 구매연도: ${device.releaseYear}`
      );

      if (!device.releaseYear) {
        console.log(`❌ ${device.deviceName}: 구매연도 없음`);
        return false;
      }

      // TV 카테고리만 체크
      const category = device.category?.toLowerCase() || "";
      const isTargetCategory =
        category.includes("tv") ||
        category.includes("television") ||
        category.includes("텔레비전");

      if (!isTargetCategory) {
        console.log(`❌ ${device.deviceName}: TV 카테고리 아님 (${category})`);
        return false;
      }

      const deviceAge = currentYear - parseInt(device.releaseYear);
      console.log(
        `🔍 ${device.deviceName}: 구매연도 ${device.releaseYear}, 나이 ${deviceAge}년`
      );

      if (deviceAge >= 10) {
        console.log(`✅ ${device.deviceName}: 노후화 대상 (${deviceAge}년)`);
        return true;
      } else {
        console.log(
          `❌ ${device.deviceName}: 노후화 대상 아님 (${deviceAge}년 < 10년)`
        );
        return false;
      }
    });

    if (agingDevices.length > 0) {
      const deviceNames = agingDevices
        .map((device) => device.deviceName)
        .join(", ");

      console.log("📢 TV 노후화 알림 추가:", deviceNames);

      // 새로운 알림 스토어 형식으로 알림 추가
      addNotification({
        type: "warning",
        title: "TV 노후화 알림",
        message: `${deviceNames}\n기기 추천을 받아보시겠습니까?`,
        button: {
          text: "바로 보기",
          onClick: () => {
            // 추천 페이지로 이동 (productId 2052)
            window.location.href = `/recommend?productId=2052`;
          },
        },
      });

      // 알림 추가 완료 표시
      localStorage.setItem(notificationKey, "true");
      console.log("✅ TV 노후화 알림 추가 완료");
    } else {
      console.log("❌ 노후화 대상 TV 기기 없음");
    }
  };

  // TV 전력 타이머 시작/정지 함수
  const controlTvPowerTimer = (isOn: boolean) => {
    setTvPowerData((prev) => {
      const updatedData = {
        ...prev,
        isRunning: isOn,
        startTime: isOn ? Date.now() : null,
      };
      localStorage.setItem("tvPowerData", JSON.stringify(updatedData));
      return updatedData;
    });
  };

  // TV 전력 계산 함수
  let saveCounter = 0;
  const updateTvPowerConsumption = () => {
    const TV_POWER_WATTS = 150; // TV 소비 전력 150W
    const POWER_PER_10_SECONDS = TV_POWER_WATTS / 360; // 10초당 소비 전력 (Wh)

    setTvPowerData((prev) => {
      if (!prev.isRunning) return prev;

      const newEnergy = prev.energy + POWER_PER_10_SECONDS;
      const updatedData = { ...prev, energy: newEnergy };

      // TV 전력 증가분을 실시간 요금에 반영
      const UNIT_PRICE = 120; // 원/kWh
      const energyIncreasekWh = POWER_PER_10_SECONDS / 1000; // Wh를 kWh로 변환
      const costIncrease = energyIncreasekWh * UNIT_PRICE; // 증가한 요금

      console.log(`📺 TV 전력 증가: ${POWER_PER_10_SECONDS.toFixed(2)} Wh`);
      console.log(`💰 TV 요금 증가: ${costIncrease.toFixed(4)}원`);

      // 실시간 요금에 TV 증가분 추가
      setRealTimePrice((prevPrice: number) => {
        const newPrice = prevPrice + costIncrease;
        console.log(
          `💳 TV로 인한 실시간 요금 업데이트: ${prevPrice.toFixed(2)}원 → ${newPrice.toFixed(2)}원`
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

      // 6번째마다 (1분마다) localStorage에 저장
      saveCounter++;
      if (saveCounter >= 6) {
        localStorage.setItem("tvPowerData", JSON.stringify(updatedData));
        saveCounter = 0;
      }

      return updatedData;
    });
  };

  // TV 전력 누적 타이머
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (tvPowerData.isRunning) {
      interval = setInterval(updateTvPowerConsumption, 10000); // 10초마다 실행
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [tvPowerData.isRunning]);

  // 사용자 기기 목록 가져오기
  useEffect(() => {
    const fetchUserDevices = async () => {
      try {
        // 이미 저장된 기기가 있으면 API 호출 건너뛰기
        const savedDevices = localStorage.getItem("userDevices");
        console.log("📱 저장된 기기 확인:", savedDevices);

        if (savedDevices && JSON.parse(savedDevices).length > 0) {
          console.log("📱 저장된 기기 목록 사용, API 호출 건너뛰기");
          const devices = JSON.parse(savedDevices);
          setUserDevices(devices);
          setIsLoadingDevices(false);

          // 이미 초기화된 적이 없다면 알림 체크 (한 번만)
          if (!notificationsInitialized) {
            checkAndAddDeviceYearNotification(devices);
            checkDeviceAging(devices);
            setNotificationsInitialized(true);
          }
          return;
        }

        console.log("🔄 API에서 기기 목록 불러오는 중...");
        setIsLoadingDevices(true);
        // userApi와 같은 방식으로 axios 사용
        const { default: axios } = await import("axios");
        const userHttpClient = axios.create({
          baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
          timeout: 10000,
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });

        const response = await userHttpClient.get("/api/v1/devices");
        const devices = response.data.data || [];

        console.log(
          "✅ API에서 기기 목록 불러오기 완료:",
          devices.length,
          "개"
        );
        setUserDevices(devices);
        // localStorage에 기기 목록 저장
        localStorage.setItem("userDevices", JSON.stringify(devices));

        // 알림 초기화 상태가 아니라면 알림 체크 (한 번만)
        if (!notificationsInitialized) {
          // 구매 연도가 없는 기기가 있는지 확인하고 알림 추가
          checkAndAddDeviceYearNotification(devices);

          // 노후화된 기기가 있는지 확인하고 알림 추가
          checkDeviceAging(devices);

          setNotificationsInitialized(true);
        }

        // 기존 상태 확인 후 새로운 기기만 false로 초기화
        const savedStates = localStorage.getItem("deviceStates");
        const existingStates = savedStates ? JSON.parse(savedStates) : {};

        const updatedStates: Record<string, boolean> = { ...existingStates };
        devices.forEach((device: any) => {
          // 새로운 기기만 false로 초기화, 기존 기기는 상태 유지
          if (!(device.stDeviceId in updatedStates)) {
            updatedStates[device.stDeviceId] = false;
          }
        });
        setDeviceStates(updatedStates);
        localStorage.setItem("deviceStates", JSON.stringify(updatedStates));

        // TV가 켜져있는 상태로 초기화되었다면 타이머 시작
        const tvDevice = devices.find(
          (device: any) => device.category === "Television"
        );
        if (tvDevice && updatedStates[tvDevice.stDeviceId]) {
          controlTvPowerTimer(true);
          console.log("📺 초기화 시 TV가 켜져있어서 전력 타이머 시작");
        }
      } catch (error) {
        console.error("❌ 사용자 기기 목록 조회 오류:", error);
      } finally {
        console.log("🏁 기기 목록 로딩 완료");
        setIsLoadingDevices(false);
      }
    };

    fetchUserDevices();
  }, []);

  // 기기 토글 함수 - stDeviceId 기반으로 변경
  const toggleDevice = async (stDeviceId: string) => {
    const cookies = document.cookie.split(";").reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    let locationId = cookies["locationId"];

    // 쿠키에 locationId가 없으면 사용자 정보에서 가져오기
    if (!locationId) {
      try {
        const { default: axios } = await import("axios");
        const userHttpClient = axios.create({
          baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
          timeout: 10000,
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });

        const userResponse = await userHttpClient.get("/api/v1/users/me");
        locationId = userResponse.data.data?.locationId;

        if (!locationId) {
          console.warn("사용자 정보에서도 locationId를 찾을 수 없습니다.");
          return;
        }
      } catch (error) {
        console.error("사용자 정보 조회 실패:", error);
        return;
      }
    }

    const currentState = deviceStates[stDeviceId];
    const newState = !currentState;

    // 임시로 상태만 토글 (control API 없음)
    setDeviceStates((prev) => {
      const newStates = {
        ...prev,
        [stDeviceId]: newState,
      };
      // localStorage에 상태 저장
      localStorage.setItem("deviceStates", JSON.stringify(newStates));
      return newStates;
    });

    // TV인 경우 전력 타이머 제어
    const tvDevice = getTvDevice();
    if (tvDevice && stDeviceId === tvDevice.stDeviceId) {
      controlTvPowerTimer(newState);
      console.log(`📺 수동 TV 전력 타이머 ${newState ? "시작" : "정지"}`);
    }
  };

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

  // 기기 카테고리별 컴포넌트 매핑
  const getCategoryMapping = (category: string): string => {
    const categoryMap: Record<string, string> = {
      AirConditioner: "airConditioner",
      Television: "television",
      Dryer: "dryer",
      Washer: "washingMachine",
      // 추가 카테고리들
      Refrigerator: "refrigerator",
    };
    return categoryMap[category] || "unknown";
  };

  // 사용자 기기를 기반으로 LayoutGrid에 전달할 동적 데이터 생성
  const getDynamicDeviceData = () => {
    const deviceData: any = {};

    userDevices.forEach((device) => {
      const componentType = getCategoryMapping(device.category);
      if (componentType !== "unknown") {
        deviceData[componentType] = {
          isOn: deviceStates[device.stDeviceId] || false,
          onToggle: () => {}, // 터치 조작 비활성화 - SSE로만 상태 업데이트
          deviceInfo: device, // 추가 기기 정보
        };
      }
    });

    return deviceData;
  };

  // 터치 이벤트 처리 - 모든 useState는 조건부 리턴 전에 호출되어야 함
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);

  // locationId를 이용한 자동 연결 처리 함수
  const handleLocationIdConnection = async (
    locationId: string,
    source: string
  ) => {
    console.log(`🔄 ${source}에서 locationId 발견:`, locationId);
    console.log("🔄 connectionCode 발급을 위한 GET 요청 시작");

    try {
      // 계정 연결 시 LocalStorage 초기화
      localStorage.clear();
      console.log("🧹 LocalStorage 초기화 완료");

      // 1단계: locationId로 connectionCode 발급
      const codeResponse = await fetch(
        `/smart/auth/code?locationId=${locationId}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      console.log("📡 connectionCode 발급 API 응답 상태:", codeResponse.status);
      const codeData = await codeResponse.json();
      console.log("✅ connectionCode 발급 성공:", codeData);

      const connectionCode = codeData.connectionCode;
      if (!connectionCode) {
        throw new Error("connectionCode가 없습니다");
      }

      console.log("🔄 2단계: connectionCode로 로그인 시작");

      // 2단계: connectionCode로 로그인
      const loginResponse = await fetch("/api/v1/auth/connection-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          connectionCode: connectionCode,
        }),
      });

      console.log("📡 connection-login API 응답 상태:", loginResponse.status);
      console.log("🍪 응답 후 쿠키:", document.cookie);

      const loginData = await loginResponse.json();
      console.log("✅ connection-login 성공:", loginData);

      if (loginData.success && loginData.data.cookieSet) {
        console.log(`🎉 ${source} 계정 연결 성공!`);

        // 임시: 응답에 토큰이 있다면 localStorage에 저장
        if (loginData.data.token) {
          console.log("💾 응답에서 토큰을 찾아 localStorage에 저장합니다.");
          localStorage.setItem("jwt_token", loginData.data.token);
        }

        // 쿠키에서 WATTSUP_AUTH 확인
        const cookies = document.cookie.split(";").reduce(
          (acc, cookie) => {
            const [key, value] = cookie.trim().split("=");
            acc[key] = value;
            return acc;
          },
          {} as Record<string, string>
        );

        if (cookies["WATTSUP_AUTH"]) {
          console.log(
            "🎉 WATTSUP_AUTH 쿠키가 성공적으로 설정됨:",
            cookies["WATTSUP_AUTH"]
          );
        }

        console.log(`✅ ${source} 연동 프로세스 완료`);
      } else {
        console.error(`❌ ${source} connection-login 실패:`, loginData);
      }
    } catch (error) {
      console.error(`❌ ${source} 연동 프로세스 실패:`, error);
    }
  };

  // OAuth 결과 파라미터 처리
  useEffect(() => {
    const auth = searchParams.get("auth");
    const setup = searchParams.get("setup");
    const message = searchParams.get("message");
    const code = searchParams.get("code"); // authorization code
    const locationId = searchParams.get("locationId"); // 새로 연결하기에서 받은 locationId

    if (auth === "success") {
      console.log("🎉 OAuth 로그인 성공!");
      if (setup === "complete") {
        console.log("✅ SmartThings 설정 완료!");
      }

      // 저장된 토큰 정보 확인
      const accessToken = localStorage.getItem("accessToken");
      const refreshToken = localStorage.getItem("refreshToken");
      const tokenType = localStorage.getItem("tokenType");

      console.log("💾 저장된 토큰 정보:");
      console.log("📝 Access Token:", accessToken || "없음");
      console.log("🔄 Refresh Token:", refreshToken || "없음");
      console.log("🏷️ Token Type:", tokenType || "없음");

      // 쿠키에서 토큰 확인 (백엔드에서 쿠키로 토큰을 설정했을 수도 있음)
      console.log("🍪 전체 쿠키:", document.cookie);

      // 쿠키를 파싱해서 개별적으로 확인
      const cookies = document.cookie.split(";").reduce(
        (acc, cookie) => {
          const [key, value] = cookie.trim().split("=");
          acc[key] = value;
          return acc;
        },
        {} as Record<string, string>
      );

      console.log("🔍 파싱된 쿠키들:");
      Object.entries(cookies).forEach(([key, value]) => {
        console.log(`  ${key}: ${value}`);
      });

      // 일반적인 토큰 쿠키 이름들 확인
      const tokenCookieNames = [
        "refreshToken",
        "refresh_token",
        "accessToken",
        "access_token",
        "token",
        "authToken",
        "jwt",
      ];
      tokenCookieNames.forEach((name) => {
        if (cookies[name]) {
          console.log(`✅ ${name} 쿠키 발견:`, cookies[name]);
        }
      });

      // authorization code가 있다면 토큰 발급 시도
      if (code) {
        console.log("🔑 Authorization Code 발견:", code);
        console.log("🔄 토큰 발급 API 호출 중...");

        fetch("/smart/auth/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            authorizationCode: code,
          }),
        })
          .then((response) => {
            console.log("📡 토큰 발급 API 응답 상태:", response.status);
            return response.json();
          })
          .then((data) => {
            console.log("✅ 토큰 발급 성공:", data);
            if (data.success && data.data) {
              console.log("📝 Access Token:", data.data.accessToken);
              console.log("🔄 Refresh Token:", data.data.refreshToken);
              console.log("⏰ Expires In:", data.data.expiresIn);
              console.log("🏷️ Token Type:", data.data.tokenType);

              // localStorage에 저장
              localStorage.setItem("accessToken", data.data.accessToken);
              localStorage.setItem("refreshToken", data.data.refreshToken);
              localStorage.setItem("tokenType", data.data.tokenType);
              console.log("💾 토큰이 localStorage에 저장되었습니다.");
            }
          })
          .catch((error) => {
            console.error("❌ 토큰 발급 실패:", error);
          });
      } else {
        console.log("⚠️ Authorization Code가 URL에 없습니다.");
      }

      // 파라미터 정리 (중복 실행 방지)
      setSearchParams({}, { replace: true });
    } else if (auth === "error") {
      console.error("❌ OAuth 로그인 실패:", message);
      // 파라미터 정리
      setSearchParams({}, { replace: true });
    }

    // 쿠키에서 locationId 확인 (OAuth 후 자동 연동)
    const cookies = document.cookie.split(";").reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    const cookieLocationId = cookies["locationId"];
    if (cookieLocationId && !auth && !locationId) {
      handleLocationIdConnection(cookieLocationId, "OAuth 쿠키");
    }

    // URL 파라미터에서 온 locationId 처리 (수동 연결)
    if (locationId && !auth) {
      handleLocationIdConnection(locationId, "URL 파라미터");
      // 파라미터 정리
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // SSE 재연결을 위한 상태
  const [sseRetryCount, setSseRetryCount] = useState(0);
  const maxRetries = 3;

  // SSE 연결 상태 관리
  const [sseConnectionStatus, setSseConnectionStatus] = useState<
    "disconnected" | "connecting" | "connected"
  >("disconnected");
  const [lastSSEEventTime, setLastSSEEventTime] = useState<number>(Date.now());

  // EventSource 인스턴스를 저장할 ref
  const eventSourceRef = useRef<EventSource | null>(null);

  // Shared Worker 인스턴스를 저장할 ref
  const sharedWorkerRef = useRef<SharedWorker | null>(null);
  const workerPortRef = useRef<MessagePort | null>(null);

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
        setLastSSEEventTime(Date.now()); // 탭 비활성화 시점 기록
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

  // Shared Worker를 이용한 SSE 연결 관리
  useEffect(() => {
    const initializeSharedWorker = async () => {
      // Shared Worker 지원 여부 확인
      if (typeof SharedWorker === "undefined") {
        console.warn(
          "⚠️ Shared Worker를 지원하지 않는 브라우저입니다. 일반 SSE를 사용합니다."
        );
        initializeDirectSSE();
        return;
      }

      try {
        console.log("🔗 Shared Worker를 통한 SSE 연결 시작");

        // Shared Worker 인스턴스 생성
        const worker = new SharedWorker("/sse-worker.js");
        sharedWorkerRef.current = worker;
        workerPortRef.current = worker.port;

        // Worker와의 메시지 핸들링
        worker.port.onmessage = (e) => {
          const { type, status, data, timestamp } = e.data;

          switch (type) {
            case "connection_status":
              console.log(`🔗 Shared Worker 연결 상태: ${status}`);
              setSseConnectionStatus(
                status as "disconnected" | "connecting" | "connected"
              );
              if (status === "connected") {
                setLastSSEEventTime(Date.now());
              }
              break;

            case "sse_event":
              console.log("📨 Shared Worker에서 SSE 이벤트 수신:", data);
              setLastSSEEventTime(timestamp);
              handleSSEEvent(data);
              break;

            case "pong":
              // Worker가 살아있음을 확인
              setLastSSEEventTime(timestamp);
              break;

            default:
              console.log("알 수 없는 Worker 메시지:", e.data);
          }
        };

        worker.port.addEventListener("messageerror", (error: MessageEvent) => {
          console.error("❌ Shared Worker 에러:", error);
          setSseConnectionStatus("disconnected");
        });

        // Worker 시작
        worker.port.start();

        // LocationId 가져오기
        const cookies = document.cookie.split(";").reduce(
          (acc, cookie) => {
            const [key, value] = cookie.trim().split("=");
            acc[key] = value;
            return acc;
          },
          {} as Record<string, string>
        );

        let locationId = cookies["locationId"];

        // 쿠키에 locationId가 없으면 사용자 정보에서 가져오기
        if (!locationId) {
          try {
            const { default: axios } = await import("axios");
            const userHttpClient = axios.create({
              baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
              timeout: 10000,
              headers: {
                "Content-Type": "application/json",
              },
              withCredentials: true,
            });

            const userResponse = await userHttpClient.get("/api/v1/users/me");
            locationId = userResponse.data.data?.locationId;

            if (!locationId) {
              console.warn("사용자 정보에서도 locationId를 찾을 수 없습니다.");
              return;
            }
          } catch (error) {
            console.error("사용자 정보 조회 실패:", error);
            return;
          }
        }

        // Worker에 locationId 전송하여 SSE 연결 시작
        worker.port.postMessage({
          type: "init",
          data: { locationId },
        });

        console.log("✅ Shared Worker 초기화 완료");
      } catch (error) {
        console.error("❌ Shared Worker 초기화 실패:", error);
        console.log("🔄 일반 SSE 연결로 폴백");
        initializeDirectSSE();
      }
    };

    initializeSharedWorker();

    // 정리 함수
    return () => {
      if (workerPortRef.current) {
        workerPortRef.current.close();
        workerPortRef.current = null;
      }
      if (sharedWorkerRef.current) {
        sharedWorkerRef.current = null;
      }
    };
  }, []);

  // SSE 이벤트 처리 함수 분리
  const handleSSEEvent = (eventData: any) => {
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
      const powerData = eventData.powerData;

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
        const newData = {
          ...prev,
          [deviceId]: {
            energy: powerData.energy,
            power: powerData.power,
            deviceName: eventData.deviceName,
            lastUpdated: eventData.timestamp,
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

  // 기존 직접 SSE 연결 (폴백용)
  const initializeDirectSSE = async () => {
    console.log("🔄 직접 SSE 연결 시작 (Shared Worker 폴백)");

    const cookies = document.cookie.split(";").reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    let locationId = cookies["locationId"];

    // 쿠키에 locationId가 없으면 사용자 정보에서 가져오기
    if (!locationId) {
      try {
        const { default: axios } = await import("axios");
        const userHttpClient = axios.create({
          baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
          timeout: 10000,
          headers: {
            "Content-Type": "application/json",
          },
          withCredentials: true,
        });

        const userResponse = await userHttpClient.get("/api/v1/users/me");
        locationId = userResponse.data.data?.locationId;

        if (!locationId) {
          console.warn("사용자 정보에서도 locationId를 찾을 수 없습니다.");
          return;
        }
      } catch (error) {
        console.error("사용자 정보 조회 실패:", error);
        return;
      }
    }

    // EventSource 인스턴스 생성
    const sseUrl = `/smart/events?locationId=${locationId}`;
    console.log("🔗 직접 SSE 연결 시도:", sseUrl);

    setSseConnectionStatus("connecting");
    const eventSource = new EventSource(sseUrl);
    eventSourceRef.current = eventSource;

    // 연결 성공 시 호출
    eventSource.onopen = () => {
      console.log("✅ 직접 SSE 연결 성공!");
      setSseRetryCount(0);
      setSseConnectionStatus("connected");
      setLastSSEEventTime(Date.now());
    };

    // 메시지 수신 시 호출
    eventSource.onmessage = (event) => {
      console.log("📨 직접 SSE 메시지 수신:", event.data);
      setLastSSEEventTime(Date.now());

      try {
        const eventData = JSON.parse(event.data);
        handleSSEEvent(eventData);
      } catch (error) {
        console.error("❌ 직접 SSE 이벤트 파싱 오류:", error);
      }
    };

    // 에러 발생 시 호출
    eventSource.onerror = (error) => {
      console.error("❌ 직접 SSE 연결 에러:", error);
      setSseConnectionStatus("disconnected");

      if (import.meta.env.DEV) {
        console.log(
          "💡 로컬 환경에서는 SSE 서버가 없어서 연결 실패가 정상입니다."
        );
      } else if (sseRetryCount < maxRetries) {
        console.log(
          `🔄 직접 SSE 재연결 시도 (${sseRetryCount + 1}/${maxRetries})`
        );
        setSseRetryCount((prev) => prev + 1);

        setTimeout(() => {
          initializeDirectSSE();
        }, 3000);
      } else {
        console.log("❌ 직접 SSE 재연결 최대 시도 횟수 초과");
      }

      eventSource.close();
      eventSourceRef.current = null;
    };

    // 정리 함수
    return () => {
      eventSource.close();
      eventSourceRef.current = null;
      setSseConnectionStatus("disconnected");
    };
  };

  // API 훅들 사용
  const { data: currentUser, error: userError } = useCurrentUser();
  const { data: userTitle } = useUserTitle();
  const { data: applianceUsage } = useApplianceUsage("monthly");

  // 기존 billing forecast 사용 제거
  const billingForecast: any = null;
  const billingError: any = null;

  // 월별 days 계산 (당월 1일 ~ 오늘)
  const monthlyPowerDeltasRequest = useMemo(() => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const firstDay = new Date(
      koreaToday.getFullYear(),
      koreaToday.getMonth(),
      1
    );
    const diffDays =
      Math.ceil(
        (koreaToday.getTime() - firstDay.getTime()) / (1000 * 60 * 60 * 24)
      ) + 1;
    return { days: Math.max(diffDays, 1) };
  }, []);

  // 월간 전력 변화량 가져오기 (H019 고정)
  const { data: monthlyPowerDeltas } = usePowerDeltas(
    monthlyPowerDeltasRequest
  );

  // 월간 kWh 합계 (H019, ch02/ch06/ch11/ch13만)
  const monthlyKwh = useMemo(() => {
    if (!monthlyPowerDeltas || monthlyPowerDeltas.length === 0) return 0;
    const HOUSE_ID = "H019";
    const TARGETS = ["ch02", "ch06", "ch11", "ch13"];
    let sum = 0;

    monthlyPowerDeltas.forEach((day: PowerDeltaData) => {
      const house = day.houses?.find((h) => h.houseId === HOUSE_ID);
      if (!house) return;
      house.appliances.forEach((appliance) => {
        if (!TARGETS.includes(appliance.deviceId)) return;
        const dailyWh = appliance.power_delta.reduce(
          (s, v) => s + Math.abs(v),
          0
        );
        sum += dailyWh / 1000; // kWh
      });
    });

    return Math.round(sum * 100) / 100; // 소수 2자리 반올림
  }, [monthlyPowerDeltas]);

  // 9월 예상 요금 (누진세 미적용, kWh당 121.32원)
  const monthlyCost = useMemo(() => {
    const UNIT = 121.32;
    return Math.round(monthlyKwh * UNIT * 100) / 100;
  }, [monthlyKwh]);

  // AI 예측량 기반 추가 요금 (H019 고정)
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
        // 대상 채널만 합산 (tv ch02, washer ch06, dryer ch11, air conditioner ch13)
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

  // 지난달 비교: N2일(지난달 전체 + 이번달 어제까지)과 N1일(이번달 어제까지) 차이로 계산
  const { n1Days, n2Days } = useMemo(() => {
    const today = new Date();
    const koreaToday = new Date(
      today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
    );
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);

    const lastMonthLast = new Date(
      koreaToday.getFullYear(),
      koreaToday.getMonth(),
      0
    );
    const prevMonthDays = lastMonthLast.getDate();
    const n1 = Math.max(yesterday.getDate(), 1);
    const n2 = prevMonthDays + n1;
    return { n1Days: n1, n2Days: n2 };
  }, []);

  const { data: powerDeltasN2 } = usePowerDeltas({ days: n2Days });
  const { data: powerDeltasN1 } = usePowerDeltas({ days: n1Days });

  const sumKwhFromData = useCallback((arr: PowerDeltaData[] | undefined) => {
    if (!arr || arr.length === 0) return 0;
    const HOUSE_ID = "H019";
    const TARGETS = ["ch02", "ch06", "ch11", "ch13"];
    let sum = 0;
    arr.forEach((day) => {
      const house =
        day.houses?.find((h) => h.houseId === HOUSE_ID) ||
        (day.houses && day.houses[0]);
      if (!house) return;
      house.appliances.forEach((appliance) => {
        if (!TARGETS.includes(appliance.deviceId)) return;
        const dailyWh = appliance.power_delta.reduce(
          (s, v) => s + Math.abs(v),
          0
        );
        sum += dailyWh / 1000;
      });
    });
    return sum;
  }, []);

  const { previousKwh, previousCost } = useMemo(() => {
    const totalN2 = sumKwhFromData(powerDeltasN2);
    const totalN1 = sumKwhFromData(powerDeltasN1);
    const prevKwh = Math.max(0, totalN2 - totalN1);
    const UNIT = 121.32;
    return {
      previousKwh: Math.round(prevKwh * 100) / 100,
      previousCost: Math.round(prevKwh * UNIT),
    };
  }, [powerDeltasN2, powerDeltasN1, sumKwhFromData]);

  // 이번달도 정수 금액으로 변환해 비교 차트에 전달
  const currentCostInt = useMemo(() => Math.round(monthlyCost), [monthlyCost]);
  // 표시/절약 계산에 사용할 (이번달 + 예측) 정수 금액
  const combinedCurrentCostInt = useMemo(
    () => Math.round((monthlyCost > 0 ? monthlyCost : 0) + forecastExtraCost),
    [monthlyCost, forecastExtraCost]
  );

  // 임시 시연용: 지난달 금액에 12,000원 가산 표시
  const previousCostDisplay = useMemo(
    () => previousCost + 12000,
    [previousCost]
  );

  // 절약/낭비 메시지: 지난달-이번달, 데이터 없으면 1,000원 고정
  const savingsMessage = useMemo(() => {
    const prev = previousCostDisplay || 0;
    const curr = combinedCurrentCostInt || 0;
    const noData = prev === 0 && curr === 0;
    const amount = noData ? 1000 : Math.abs(prev - curr);
    const isSaving = noData ? true : prev > curr;
    return `${amount.toLocaleString()}원 ${isSaving ? "절약" : "낭비"}`;
  }, [previousCostDisplay, combinedCurrentCostInt]);

  // 에러 상태 처리
  if (userError) {
    console.warn("User data loading failed, using mock data");
  }

  // billing forecast는 사용하지 않음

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

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50;
    const isRightSwipe = distance < -50;

    if (isLeftSwipe) {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }
    if (isRightSwipe) {
      setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    }

    // 터치 상태 초기화
    setTouchStart(0);
    setTouchEnd(0);
  };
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
