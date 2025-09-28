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
  monthlyData: unknown[];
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
        width: "100%",
        height: "100%",
        overflowY: "auto",
        paddingBottom: "20px",
      }}
    >
      <style>{`
            .scrollbar-hide::-webkit-scrollbar { display: none; }
            .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          `}</style>

      {/* 사용자 칭호 카드 - 반응형으로 수정 */}
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          height: "180px",
          padding: "10px",
          margin: "0 auto",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "10px",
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

      {/* 주간 평균 시간 / 피크 데이 카드들 - 반응형으로 수정 */}
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          height: "90px",
          padding: "0 10px",
          margin: "0 auto",
          boxSizing: "border-box",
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
            weeklyAnalysis={weeklyAnalysis}
            patternMostUsedDay={patternMostUsedDay}
            patternMostUsedDevice={patternMostUsedDevice}
            stableHouseWeeklyHours={stableHouseWeeklyHours}
            formatDateToDayOfWeek={formatDateToDayOfWeek}
            formatHourToAmPmDetailed={formatHourToAmPmDetailed}
          />
        )}
      </div>

      {/* Period Hourly Chart - 반응형으로 수정 */}
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          height: "280px",
          padding: "10px",
          margin: "0 auto",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          marginBottom: "10px",
          marginTop: "15px",
        }}
      >
        <PeriodHourlyChartBlock
          monthlyData={monthlyData}
          maxUsage={maxUsage}
          currentMonthName={currentMonthName}
          currentMonthInfo={currentMonthInfo}
          forecastLoading={forecastLoading}
        />
      </div>

      {/* Background Hero */}
      <BackgroundHero
        weeklyAnalysis={weeklyAnalysis}
        formatHourToAmPmDetailed={formatHourToAmPmDetailed}
        getBackgroundImage={getBackgroundImage}
      />

      {/* Hamster Wheel Card - 반응형으로 수정 */}
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          height: "280px",
          padding: "10px",
          margin: "0 auto",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginTop: "20px",
          marginBottom: "15px",
        }}
      >
        <HamsterWheelCard averageHours={stableHouseWeeklyHours} />
      </div>

      {/* Weekly Calendar - 반응형으로 수정 */}
      <div
        style={{
          width: "100%",
          maxWidth: "450px",
          height: "280px",
          padding: "5px 10px 5px 10px",
          margin: "0 auto",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <WeeklyCalendarBlock
          weeklyAnalysis={weeklyAnalysis}
          patternMostUsedDay={patternMostUsedDay}
          formatDateToDayOfWeek={formatDateToDayOfWeek}
        />
      </div>
    </div>
  );
}
