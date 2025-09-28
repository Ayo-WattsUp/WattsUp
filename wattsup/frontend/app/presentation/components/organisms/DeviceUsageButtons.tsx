import UsageButtons from "../../components/molecules/UsageButtons";

interface DeviceUsageButtonsProps {
  stableDeviceWeeklyHours: number;
  selectedDevice?: { deviceName?: string; category?: string } | null;
  availableDevices: any[];
  getApiDeviceByCategory: (
    category: string,
    availableDevices: any[]
  ) => any | undefined;
  deviceWeeklyUsage?: {
    mostUsedDay?: { day?: string };
    efficiency?: number | string;
    peakHour?: number;
  } | null;
  devicePatternAnalysis: {
    mostUsedDay: { day: string };
    efficiency: number | string;
    peakTime: string;
  };
  formatHourToAmPmDetailed: (hour: number) => string;
  calculateDevicePeakDay: (deviceId: string) => { day: string };
}

export default function DeviceUsageButtons({
  stableDeviceWeeklyHours,
  selectedDevice,
  availableDevices,
  getApiDeviceByCategory,
  deviceWeeklyUsage,
  devicePatternAnalysis,
  formatHourToAmPmDetailed,
  calculateDevicePeakDay,
}: DeviceUsageButtonsProps) {
  const mostUsedDay = (() => {
    if (selectedDevice && availableDevices.length > 0) {
      const matched = getApiDeviceByCategory(
        selectedDevice.category || "",
        availableDevices
      );
      if (matched) return calculateDevicePeakDay(matched.deviceId).day;
    }
    return (
      deviceWeeklyUsage?.mostUsedDay?.day ||
      devicePatternAnalysis.mostUsedDay.day
    );
  })();

  const efficiency = String(
    deviceWeeklyUsage?.efficiency ?? devicePatternAnalysis.efficiency
  );
  const peakTime =
    deviceWeeklyUsage?.peakHour !== undefined
      ? formatHourToAmPmDetailed(deviceWeeklyUsage.peakHour)
      : devicePatternAnalysis.peakTime;

  return (
    <UsageButtons
      weeklyAverageHours={stableDeviceWeeklyHours}
      mostUsedDay={mostUsedDay}
      mostUsedDevice={selectedDevice?.deviceName || "기기"}
      efficiency={efficiency}
      peakTime={peakTime}
      isDeviceView={true}
    />
  );
}
