import { useCallback, useEffect, useMemo, useState } from "react";

interface TvPowerData {
  energy: number;
  date: string;
  isRunning: boolean;
  startTime: number | null;
}

interface NotificationButton {
  text: string;
  onClick: () => void;
}
interface NotificationPayload {
  type: "info" | "warning" | "error" | "success";
  title: string;
  message: string;
  button?: NotificationButton;
}
interface Device {
  deviceId: number;
  stDeviceId: string;
  deviceName: string;
  category: string;
  manufacturer: string;
  releaseYear?: string;
}
interface UseDeviceManagementParams {
  addNotification: (payload: NotificationPayload) => void;
  setRealTimePrice: React.Dispatch<React.SetStateAction<number>>;
}

export const useDeviceManagement = ({
  addNotification,
  setRealTimePrice,
}: UseDeviceManagementParams) => {
  // 사용자 기기 목록 상태
  const [userDevices, setUserDevices] = useState<Device[]>(() => {
    const savedDevices = localStorage.getItem("userDevices");
    return savedDevices ? JSON.parse(savedDevices) : [];
  });
  const [isLoadingDevices, setIsLoadingDevices] = useState(true);

  // 기기 상태 (on/off)
  const [deviceStates, setDeviceStates] = useState<Record<string, boolean>>(
    () => {
      const savedStates = localStorage.getItem("deviceStates");
      return savedStates ? JSON.parse(savedStates) : {};
    }
  );

  // 전력량 데이터 관리
  const [devicePowerData, setDevicePowerData] = useState<
    Record<
      string,
      {
        energy: number; // Wh
        power: number; // W
        deviceName: string;
        lastUpdated: string;
      }
    >
  >(() => {
    const saved = localStorage.getItem("devicePowerData");
    const today = new Date().toDateString();
    if (saved) {
      const data = JSON.parse(saved);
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

  // 마지막 누적값과 기준값
  const [deviceLastCumulativeEnergy, setDeviceLastCumulativeEnergy] = useState<
    Record<string, number>
  >(() => {
    const saved = localStorage.getItem("deviceLastCumulativeEnergy");
    return saved ? JSON.parse(saved) : {};
  });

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
      if (data.date !== today) {
        const lastCumulative = lastCumulativeSaved
          ? JSON.parse(lastCumulativeSaved)
          : {};
        const resetData = { data: lastCumulative, date: today };
        localStorage.setItem("deviceEnergyBaseline", JSON.stringify(resetData));
        return lastCumulative;
      }
      return data.data || {};
    }

    const lastCumulative = lastCumulativeSaved
      ? JSON.parse(lastCumulativeSaved)
      : {};
    const initialData = { data: lastCumulative, date: today };
    localStorage.setItem("deviceEnergyBaseline", JSON.stringify(initialData));
    return lastCumulative;
  });

  // TV 전력 데이터 및 제어
  const [tvPowerData, setTvPowerData] = useState<TvPowerData>(() => {
    const saved = localStorage.getItem("tvPowerData");
    const today = new Date().toDateString();

    if (saved) {
      const data = JSON.parse(saved);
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

  const getTvDevice = useCallback(() => {
    return userDevices.find((device) => device.category === "Television");
  }, [userDevices]);

  // 알림 로직
  const [notificationsInitialized, setNotificationsInitialized] =
    useState(false);

  const checkAndAddDeviceYearNotification = useCallback(
    (devices: Device[]) => {
      const notificationKey = "deviceYearNotificationAdded";
      const isAlreadyAdded = localStorage.getItem(notificationKey);
      if (isAlreadyAdded) return;

      const devicesWithoutYear = devices.filter((d) => !d.releaseYear);
      if (devicesWithoutYear.length > 0) {
        const deviceNames = devicesWithoutYear
          .map((d) => d.deviceName)
          .join(", ");
        addNotification({
          type: "warning",
          title: "기기 정보 입력 필요",
          message: `다음 기기의 구매 연도를 입력해주세요: ${deviceNames}`,
        });
        localStorage.setItem(notificationKey, "true");
      }
    },
    [addNotification]
  );

  const checkDeviceAging = useCallback(
    (devices: Device[]) => {
      const notificationKey = "deviceAgingNotificationAdded";
      const isAlreadyAdded = localStorage.getItem(notificationKey);
      if (isAlreadyAdded) return;

      const currentYear = new Date().getFullYear();
      const agingDevices = devices.filter((device) => {
        if (!device.releaseYear) return false;
        const category = device.category?.toLowerCase() || "";
        const isTargetCategory =
          category.includes("tv") ||
          category.includes("television") ||
          category.includes("텔레비전");
        if (!isTargetCategory) return false;
        const deviceAge = currentYear - parseInt(device.releaseYear);
        return deviceAge >= 10;
      });

      if (agingDevices.length > 0) {
        const deviceNames = agingDevices.map((d) => d.deviceName).join(", ");
        addNotification({
          type: "warning",
          title: "TV 노후화 알림",
          message: `${deviceNames}\n기기 추천을 받아보시겠습니까?`,
          button: {
            text: "바로 보기",
            onClick: () => {
              window.location.href = `/recommend?productId=2052`;
            },
          },
        });
        localStorage.setItem(notificationKey, "true");
      }
    },
    [addNotification]
  );

  // TV 전력 타이머 제어
  const controlTvPowerTimer = useCallback((isOn: boolean) => {
    setTvPowerData((prev) => {
      const updatedData = {
        ...prev,
        isRunning: isOn,
        startTime: isOn ? Date.now() : null,
      };
      localStorage.setItem("tvPowerData", JSON.stringify(updatedData));
      return updatedData;
    });
  }, []);

  // TV 전력 증가 처리 (10초 주기)
  const updateTvPowerConsumption = useCallback(() => {
    const TV_POWER_WATTS = 150;
    const POWER_PER_10_SECONDS = TV_POWER_WATTS / 360; // Wh

    setTvPowerData((prev) => {
      if (!prev.isRunning) return prev;

      const newEnergy = prev.energy + POWER_PER_10_SECONDS;
      const updatedData = { ...prev, energy: newEnergy };

      const UNIT_PRICE = 120;
      const energyIncreasekWh = POWER_PER_10_SECONDS / 1000;
      const costIncrease = energyIncreasekWh * UNIT_PRICE;

      setRealTimePrice((prevPrice: number) => {
        const newPrice = prevPrice + costIncrease;
        const today = new Date().toDateString();
        localStorage.setItem(
          "realTimePrice",
          JSON.stringify({ price: newPrice, date: today })
        );
        return newPrice;
      });

      // 1분마다 저장
      const saveCounterKey = "tvSaveCounter";
      const saved = Number(localStorage.getItem(saveCounterKey) || 0) + 1;
      if (saved >= 6) {
        localStorage.setItem("tvPowerData", JSON.stringify(updatedData));
        localStorage.setItem(saveCounterKey, "0");
      } else {
        localStorage.setItem(saveCounterKey, String(saved));
      }

      return updatedData;
    });
  }, [setRealTimePrice]);

  useEffect(() => {
    let interval: number | undefined;
    if (tvPowerData.isRunning) {
      interval = window.setInterval(updateTvPowerConsumption, 10000);
    }
    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, [tvPowerData.isRunning, updateTvPowerConsumption]);

  // 사용자 기기 목록 가져오기 및 초기화
  useEffect(() => {
    const fetchUserDevices = async () => {
      try {
        const savedDevices = localStorage.getItem("userDevices");
        if (savedDevices && JSON.parse(savedDevices).length > 0) {
          const devices = JSON.parse(savedDevices);
          setUserDevices(devices);
          setIsLoadingDevices(false);
          if (!notificationsInitialized) {
            checkAndAddDeviceYearNotification(devices);
            checkDeviceAging(devices);
            setNotificationsInitialized(true);
          }
          return;
        }

        setIsLoadingDevices(true);
        const { default: axios } = await import("axios");
        const userHttpClient = axios.create({
          baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
          timeout: 10000,
          headers: { "Content-Type": "application/json" },
          withCredentials: true,
        });
        const response = await userHttpClient.get("/api/v1/devices");
        const devices = response.data.data || [];
        setUserDevices(devices);
        localStorage.setItem("userDevices", JSON.stringify(devices));

        if (!notificationsInitialized) {
          checkAndAddDeviceYearNotification(devices);
          checkDeviceAging(devices);
          setNotificationsInitialized(true);
        }

        const savedStates = localStorage.getItem("deviceStates");
        const existingStates = savedStates ? JSON.parse(savedStates) : {};
        const updatedStates: Record<string, boolean> = { ...existingStates };
        devices.forEach((device: Device) => {
          if (!(device.stDeviceId in updatedStates)) {
            updatedStates[device.stDeviceId] = false;
          }
        });
        setDeviceStates(updatedStates);
        localStorage.setItem("deviceStates", JSON.stringify(updatedStates));

        const tvDevice = devices.find(
          (d: Device) => d.category === "Television"
        );
        if (tvDevice && updatedStates[tvDevice.stDeviceId]) {
          controlTvPowerTimer(true);
        }
      } catch (error) {
        console.error("사용자 기기 목록 조회 오류:", error);
      } finally {
        setIsLoadingDevices(false);
      }
    };

    fetchUserDevices();
  }, [
    checkAndAddDeviceYearNotification,
    checkDeviceAging,
    controlTvPowerTimer,
    notificationsInitialized,
  ]);

  // 기기 토글 (임시: 로컬 상태만)
  const toggleDevice = useCallback(
    async (stDeviceId: string) => {
      const cookies = document.cookie.split(";").reduce(
        (acc, cookie) => {
          const [key, value] = cookie.trim().split("=");
          acc[key] = value;
          return acc;
        },
        {} as Record<string, string>
      );

      let locationId = cookies["locationId"];
      if (!locationId) {
        try {
          const { default: axios } = await import("axios");
          const userHttpClient = axios.create({
            baseURL: import.meta.env.DEV ? "" : "https://j13a201a.p.ssafy.io",
            timeout: 10000,
            headers: { "Content-Type": "application/json" },
            withCredentials: true,
          });
          const userResponse = await userHttpClient.get("/api/v1/users/me");
          locationId = userResponse.data.data?.locationId;
          if (!locationId) return;
        } catch {
          return;
        }
      }

      const currentState = deviceStates[stDeviceId];
      const newState = !currentState;
      setDeviceStates((prev) => {
        const newStates = { ...prev, [stDeviceId]: newState };
        localStorage.setItem("deviceStates", JSON.stringify(newStates));
        return newStates;
      });

      const tvDevice = getTvDevice();
      if (tvDevice && stDeviceId === tvDevice.stDeviceId) {
        controlTvPowerTimer(newState);
      }
    },
    [deviceStates, getTvDevice, controlTvPowerTimer]
  );

  // 카테고리 매핑 및 LayoutGrid용 데이터 구성
  const getCategoryMapping = useCallback((category: string): string => {
    const categoryMap: Record<string, string> = {
      AirConditioner: "airConditioner",
      Television: "television",
      Dryer: "dryer",
      Washer: "washingMachine",
      Refrigerator: "refrigerator",
    };
    return categoryMap[category] || "unknown";
  }, []);

  const getDynamicDeviceData = useCallback(() => {
    const deviceData: Record<
      string,
      { isOn: boolean; onToggle: () => void; deviceInfo: Device }
    > = {};
    userDevices.forEach((device: Device) => {
      const componentType = getCategoryMapping(device.category);
      if (componentType !== "unknown") {
        deviceData[componentType] = {
          isOn: deviceStates[device.stDeviceId] || false,
          onToggle: () => {},
          deviceInfo: device,
        };
      }
    });
    return deviceData;
  }, [userDevices, deviceStates, getCategoryMapping]);

  return {
    // states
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
    // helpers
    getTvDevice,
    controlTvPowerTimer,
    toggleDevice,
    getDynamicDeviceData,
  };
};
