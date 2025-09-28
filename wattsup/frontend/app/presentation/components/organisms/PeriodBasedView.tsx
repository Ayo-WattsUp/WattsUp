import PeriodUsageTitle from "./PeriodUsageTitle";
import PeriodUsageButtons from "./PeriodUsageButtons";
import BackgroundHero from "./BackgroundHero";
import HamsterWheelCard from "./HamsterWheelCard";
import WeeklyCalendarBlock from "./WeeklyCalendarBlock";
import PeriodHourlyChartBlock from "./PeriodHourlyChartBlock";
import UsageButtons from "../../components/molecules/UsageButtons";

interface PeriodBasedViewProps {
  baseDate: string;
  weeklyAnalysis?: {
    primaryUsageHour: number;
    peakDay?: { date?: string };
    mostUsedDevice?: { name?: string };
  } | null;
  patternMostUsedDay: string;
  patternMostUsedDevice: string;
  stableHouseWeeklyHours: number;
  formatDateToDayOfWeek: (dateString: string) => string;
  formatHourToAmPmDetailed: (hour: number) => string;
  getBackgroundImage: (hour: number) => string;
  monthlyData: any[];
  maxUsage: number;
  currentMonthName: string;
  currentMonthInfo: { today: string | number };
  forecastLoading: boolean;
  powerDeltasLoading: boolean;
}

export default function PeriodBasedView(props: PeriodBasedViewProps) {
  const {
    baseDate,
    weeklyAnalysis,
    patternMostUsedDay,
    patternMostUsedDevice,
    stableHouseWeeklyHours,
    formatDateToDayOfWeek,
    formatHourToAmPmDetailed,
    getBackgroundImage,
    monthlyData,
    maxUsage,
    currentMonthName,
    currentMonthInfo,
    forecastLoading,
    powerDeltasLoading,
  } = props;

  return (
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
      <style>{`
            .scrollbar-hide::-webkit-scrollbar { display: none; }
            .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          `}</style>

      <div
        style={{
          width: "100%",
          height: "180px",
          padding: "10px 20px",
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
            boxShadow: "0 2px 8px rgba(0,0,0,.05)",
            overflow: "hidden",
          }}
        >
          <PeriodUsageTitle
            baseDate={baseDate}
            weeklyAnalysis={weeklyAnalysis}
          />
        </div>
      </div>

      <div
        style={{
          width: "100%",
          height: "90px",
          paddingLeft: "20px",
          paddingRight: "20px",
          backgroundColor: "transparent",
          display: "flex",
        }}
      >
        {powerDeltasLoading ? (
          <UsageButtons
            weeklyAverageHours={stableHouseWeeklyHours}
            mostUsedDay={"로딩중"}
            mostUsedDevice={"로딩중"}
            peakTime={"로딩중"}
          />
        ) : (
          <PeriodUsageButtons
            stableHouseWeeklyHours={stableHouseWeeklyHours}
            weeklyAnalysis={weeklyAnalysis}
            patternMostUsedDay={patternMostUsedDay}
            patternMostUsedDevice={patternMostUsedDevice}
            formatDateToDayOfWeek={formatDateToDayOfWeek}
            formatHourToAmPmDetailed={formatHourToAmPmDetailed}
          />
        )}
      </div>

      <div
        style={{
          width: "100%",
          height: "280px",
          paddingLeft: "20px",
          paddingRight: "20px",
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
          <BackgroundHero
            imageName={
              weeklyAnalysis?.primaryUsageHour !== undefined
                ? getBackgroundImage(weeklyAnalysis.primaryUsageHour)
                : "afternoon.png"
            }
            title="주 이용 시간"
            centerText={
              weeklyAnalysis
                ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour)
                : "오후 3시"
            }
          />
        </div>
      </div>

      <div
        style={{
          width: "100%",
          height: "280px",
          paddingLeft: "20px",
          paddingRight: "20px",
          backgroundColor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <HamsterWheelCard averageHours={stableHouseWeeklyHours} />
      </div>

      <div
        style={{
          width: "100%",
          height: "300px",
          padding: "10px 20px",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
        }}
      >
        <WeeklyCalendarBlock
          weeklyAnalysis={weeklyAnalysis}
          patternMostUsedDay={patternMostUsedDay}
          formatDateToDayOfWeek={formatDateToDayOfWeek}
        />
      </div>

      <div
        style={{
          width: "100%",
          height: "300px",
          padding: "10px 20px",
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
            boxShadow: "0 2px 8px rgba(0,0,0,.05)",
            overflow: "hidden",
          }}
        >
          <PeriodHourlyChartBlock
            data={monthlyData}
            maxUsage={maxUsage}
            monthName={`${currentMonthName} 분석`}
            today={currentMonthInfo.today}
            forecastLoading={forecastLoading}
          />
        </div>
      </div>
    </div>
  );
}
