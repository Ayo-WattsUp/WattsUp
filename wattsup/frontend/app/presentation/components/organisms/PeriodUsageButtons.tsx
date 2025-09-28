import UsageButtons from "../../components/molecules/UsageButtons";

interface PeriodUsageButtonsProps {
  stableHouseWeeklyHours: number;
  weeklyAnalysis?: {
    peakDay?: { date?: string };
    mostUsedDevice?: { name?: string };
    primaryUsageHour?: number;
  } | null;
  patternMostUsedDay: string;
  patternMostUsedDevice: string;
  formatDateToDayOfWeek: (dateString: string) => string;
  formatHourToAmPmDetailed: (hour: number) => string;
}

export default function PeriodUsageButtons({
  stableHouseWeeklyHours,
  weeklyAnalysis,
  patternMostUsedDay,
  patternMostUsedDevice,
  formatDateToDayOfWeek,
  formatHourToAmPmDetailed,
}: PeriodUsageButtonsProps) {
  return (
    <UsageButtons
      weeklyAverageHours={stableHouseWeeklyHours}
      mostUsedDay={
        weeklyAnalysis?.peakDay?.date
          ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date)
          : patternMostUsedDay
      }
      mostUsedDevice={
        weeklyAnalysis?.mostUsedDevice?.name || patternMostUsedDevice
      }
      peakTime={
        weeklyAnalysis?.primaryUsageHour !== undefined
          ? formatHourToAmPmDetailed(weeklyAnalysis.primaryUsageHour!)
          : "오후"
      }
    />
  );
}
