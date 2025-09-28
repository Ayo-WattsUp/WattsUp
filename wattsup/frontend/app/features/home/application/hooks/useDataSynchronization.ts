import { useEffect } from "react";

interface Params {
  setRealTimePrice: React.Dispatch<React.SetStateAction<number>>;
  setDeviceStates: React.Dispatch<
    React.SetStateAction<Record<string, boolean>>
  >;
  setDevicePowerData: React.Dispatch<
    React.SetStateAction<
      Record<
        string,
        {
          energy: number;
          power: number;
          deviceName: string;
          lastUpdated: string;
        }
      >
    >
  >;
  setDeviceEnergyBaseline: React.Dispatch<
    React.SetStateAction<Record<string, number>>
  >;
  setDeviceLastCumulativeEnergy: React.Dispatch<
    React.SetStateAction<Record<string, number>>
  >;
  sseConnectionStatus: "disconnected" | "connecting" | "connected";
  lastSSEEventTime: number;
}

export function useDataSynchronization({
  setRealTimePrice,
  setDeviceStates,
  setDevicePowerData,
  setDeviceEnergyBaseline,
  setDeviceLastCumulativeEnergy,
  sseConnectionStatus,
  lastSSEEventTime,
}: Params) {
  // localStorage storage 이벤트를 통한 탭 간 데이터 동기화
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "realTimePrice" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();
          if (data.date === today) {
            setRealTimePrice(data.price);
          }
        } catch (error) {
          console.error("❌ 실시간 요금 동기화 오류:", error);
        }
      }

      if (e.key === "deviceStates" && e.newValue) {
        try {
          const newStates = JSON.parse(e.newValue);
          setDeviceStates(newStates);
        } catch (error) {
          console.error("❌ 기기 상태 동기화 오류:", error);
        }
      }

      if (e.key === "devicePowerData" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();
          if (data.date === today) {
            setDevicePowerData(data.data || {});
          }
        } catch (error) {
          console.error("❌ 전력 데이터 동기화 오류:", error);
        }
      }

      if (e.key === "deviceEnergyBaseline" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const today = new Date().toDateString();
          if (data.date === today) {
            setDeviceEnergyBaseline(data.data || {});
          }
        } catch (error) {
          console.error("❌ 에너지 기준값 동기화 오류:", error);
        }
      }

      if (e.key === "deviceLastCumulativeEnergy" && e.newValue) {
        try {
          const newData = JSON.parse(e.newValue);
          setDeviceLastCumulativeEnergy(newData);
        } catch (error) {
          console.error("❌ 마지막 누적값 동기화 오류:", error);
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [
    setRealTimePrice,
    setDeviceStates,
    setDevicePowerData,
    setDeviceEnergyBaseline,
    setDeviceLastCumulativeEnergy,
  ]);

  // Page Visibility API를 이용한 탭 활성화 상태 감지
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 다른 탭이 실시간 연결 유지
        return;
      }

      try {
        const today = new Date().toDateString();

        const realTimePriceData = localStorage.getItem("realTimePrice");
        if (realTimePriceData) {
          const data = JSON.parse(realTimePriceData);
          if (data.date === today) {
            setRealTimePrice(data.price || 0);
          }
        }

        const deviceStatesData = localStorage.getItem("deviceStates");
        if (deviceStatesData) {
          setDeviceStates(JSON.parse(deviceStatesData));
        }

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
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [
    lastSSEEventTime,
    sseConnectionStatus,
    setRealTimePrice,
    setDeviceStates,
    setDevicePowerData,
  ]);
}
