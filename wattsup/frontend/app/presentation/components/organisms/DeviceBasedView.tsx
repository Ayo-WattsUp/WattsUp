import AppliancesButtonsBlock from "./AppliancesButtonsBlock";
import RecommendAlertContainer from "./RecommendAlertContainer";
import DeviceAnalysisHeader from "./DeviceAnalysisHeader";
import {
  DeviceListEmpty,
  DeviceAnalysisEmptyTitle,
  DeviceAnalysisEmptyBody,
} from "./EmptyStateBlocks";
import DeviceUsageButtons from "./DeviceUsageButtons";
import HamsterWheelCard from "./HamsterWheelCard";
import DeviceChartTotalBlock from "./DeviceChartTotalBlock";
import { getBackgroundImage } from "../../../shared/utils/patternUtils";

interface DeviceBasedViewProps {
  appliances: Array<{ deviceId: number; deviceName: string; category: string }>;
  appliancesLoading: boolean;
  selectedDeviceId: number | null;
  setSelectedDeviceId: (id: number | null) => void;
  selectedDevice: { deviceName?: string; category?: string } | null;
  availableDevices: any[];
  getApiDeviceByCategory: (category: string, apiDevices: any[]) => any | null;
  deviceWeeklyUsageLite?: {
    mostUsedDay?: { day?: string };
    efficiency?: string | number;
    peakHour?: number;
  };
  devicePatternLite: {
    mostUsedDay: { day: string };
    efficiency: string | number;
    peakTime: string;
  };
  formatHourToAmPmDetailed: (hour: number) => string;
  calculateDevicePeakDay: (deviceId: string) => { day: string };
  generateDeviceChartData: (deviceId: string) => { chartData: any[] };
  deviceWeeklyUsage?: { peakHour?: number } | null;
  weeklyAnalysis?: { primaryUsageHour: number } | null;
  stableDeviceWeeklyHours: number;
}

export default function DeviceBasedView(props: DeviceBasedViewProps) {
  const {
    appliances,
    appliancesLoading,
    selectedDeviceId,
    setSelectedDeviceId,
    selectedDevice,
    availableDevices,
    getApiDeviceByCategory,
    deviceWeeklyUsageLite,
    devicePatternLite,
    formatHourToAmPmDetailed,
    calculateDevicePeakDay,
    generateDeviceChartData,
    deviceWeeklyUsage,
    weeklyAnalysis,
    stableDeviceWeeklyHours,
  } = props;

  return (
    <>
      <AppliancesButtonsBlock
        devices={appliances}
        selectedDeviceId={selectedDeviceId}
        onDeviceSelect={setSelectedDeviceId}
        loading={appliancesLoading}
      />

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
        <style>{`.scrollbar-hide::-webkit-scrollbar{display:none}.scrollbar-hide{-ms-overflow-style:none;scrollbar-width:none}`}</style>

        <RecommendAlertContainer
          selectedDeviceCategory={selectedDevice?.category || null}
        />

        <DeviceAnalysisHeader hasDevices={appliances.length > 0} />

        {appliances.length === 0 ? (
          <>
            <DeviceListEmpty />
            <DeviceAnalysisEmptyTitle />
            <DeviceAnalysisEmptyBody />
          </>
        ) : (
          <>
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
                getApiDeviceByCategory={getApiDeviceByCategory as any}
                deviceWeeklyUsage={deviceWeeklyUsageLite as any}
                devicePatternAnalysis={devicePatternLite as any}
                formatHourToAmPmDetailed={formatHourToAmPmDetailed}
                calculateDevicePeakDay={calculateDevicePeakDay}
              />
            </div>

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
                  boxShadow: "0 2px 8px rgba(0,0,0,.05)",
                  overflow: "hidden",
                }}
              >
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
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "10px",
                    fontSize: "20px",
                    fontFamily: "Paperlogy-4Regular",
                    fontWeight: 400,
                    color: "#fff",
                  }}
                >
                  주 이용 시간
                </div>
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%,-50%)",
                    fontSize: "36px",
                    fontFamily: "Paperlogy-6SemiBold",
                    fontWeight: 600,
                    color: "#fff",
                    textAlign: "center",
                    textShadow:
                      "0.5px 0.5px 0 #000,-0.5px -0.5px 0 #000,0.5px -0.5px 0 #000,-0.5px 0.5px 0 #000,0 0.5px 0 #000,0 -0.5px 0 #000,0.5px 0 0 #000,-0.5px 0 0 #000",
                  }}
                >
                  {deviceWeeklyUsage
                    ? formatHourToAmPmDetailed(
                        deviceWeeklyUsage.peakHour as number
                      )
                    : weeklyAnalysis
                      ? formatHourToAmPmDetailed(
                          weeklyAnalysis.primaryUsageHour
                        )
                      : "오후 3시"}
                </div>
              </div>
            </div>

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
              <HamsterWheelCard averageHours={stableDeviceWeeklyHours} />
            </div>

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
              <DeviceChartTotalBlock
                selectedDeviceName={selectedDevice?.deviceName || "기기"}
                chartData={(() => {
                  if (selectedDevice && availableDevices.length > 0) {
                    const matchedApiDevice = getApiDeviceByCategory(
                      selectedDevice.category || "",
                      availableDevices
                    );
                    if (matchedApiDevice)
                      return generateDeviceChartData(matchedApiDevice.deviceId)
                        .chartData;
                  }
                  return (devicePatternLite as any).chartData || [];
                })()}
              />
            </div>
          </>
        )}
      </div>
    </>
  );
}
