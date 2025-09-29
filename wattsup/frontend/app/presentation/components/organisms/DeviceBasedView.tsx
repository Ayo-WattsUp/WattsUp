import AppliancesButtonsBlock from "./AppliancesButtonsBlock";
import RecommendAlertContainer from "./RecommendAlertContainer";
import {
  DeviceListEmpty,
  DeviceAnalysisEmptyTitle,
  DeviceAnalysisEmptyBody,
} from "./EmptyStateBlocks";
import DeviceUsageButtons from "./DeviceUsageButtons";
import HamsterWheelCard from "./HamsterWheelCard";
import DeviceChartTotalBlock from "./DeviceChartTotalBlock";
import BackgroundHero from "./BackgroundHero";
import WeeklyCalendarBlock from "./WeeklyCalendarBlock";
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
  formatDateToDayOfWeek: (dateString: string) => string;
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
    formatDateToDayOfWeek,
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
                width: "100%",
                height: "95px",
                paddingLeft: "10px",
                paddingRight: "10px",
                paddingTop: "10px",
                paddingBottom: "5px",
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

            {/* 주 이용 시간 카드만 표시 */}
            <div
              style={{
                width: "100%",
                height: "300px",
                paddingLeft: "10px",
                paddingRight: "10px",
                paddingTop: "10px",
                paddingBottom: "5px",
                boxSizing: "border-box",
                backgroundColor: "transparent",
                display: "flex",
                marginTop: "5px",
                marginBottom: "20px",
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

            <div
              style={{
                width: "100%",
                height: "280px",
                paddingLeft: "10px",
                paddingRight: "10px",
                paddingTop: "10px",
                paddingBottom: "5px",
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
                  alt="주간 최다"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    borderRadius: "10px",
                  }}
                />

                {/* 하단 오버레이 */}
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: "50%",
                    background:
                      "linear-gradient(to top, rgba(12, 12, 12, 0.4) 0%, rgba(0, 0, 0, 0) 100%)",
                    borderRadius: "0 0 8px 8px",
                    zIndex: 1,
                  }}
                />

                {/* 제목 텍스트 - 왼쪽 위 */}
                <div
                  style={{
                    position: "absolute",
                    top: "18px",
                    left: "20px",
                    fontSize: "20px",
                    fontFamily: "Paperlogy-4Regular",
                    fontWeight: 400,
                    color: "#ffffff",
                    textAlign: "left",
                    zIndex: 2,
                    textShadow: "0 2px 4px rgba(0, 0, 0, 0.8)",
                  }}
                >
                  주 이용 시간
                </div>

                {/* 시간 텍스트 - 왼쪽 위 */}
                <div
                  style={{
                    position: "absolute",
                    top: "45px",
                    left: "20px",
                    fontSize: "36px",
                    fontFamily: "Paperlogy-6SemiBold",
                    fontWeight: 600,
                    color: "#ffffff",
                    textAlign: "left",
                    zIndex: 2,
                    textShadow: "0 2px 4px rgba(0, 0, 0, 0.8)",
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
                      : "오전 12시"}
                </div>
              </div>
            </div>

            <div
              style={{
                width: "100%",
                height: "280px",
                paddingLeft: "10px",
                paddingRight: "10px",
                paddingTop: "10px",
                paddingBottom: "5px",
                backgroundColor: "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HamsterWheelCard averageHours={stableDeviceWeeklyHours} />
            </div>
          </>
        )}
      </div>
    </>
  );
}
