import WeeklyCalendar from "../../components/molecules/WeeklyCalendar";

interface WeeklyCalendarBlockProps {
  weeklyAnalysis?: { peakDay?: { date?: string } } | null;
  patternMostUsedDay: string;
  formatDateToDayOfWeek: (dateString: string) => string;
}

export default function WeeklyCalendarBlock({
  weeklyAnalysis,
  patternMostUsedDay,
  formatDateToDayOfWeek,
}: WeeklyCalendarBlockProps) {
  const peakDay = weeklyAnalysis?.peakDay?.date
    ? formatDateToDayOfWeek(weeklyAnalysis.peakDay.date)
    : patternMostUsedDay;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
        overflow: "hidden",
      }}
    >
      <WeeklyCalendar peakDay={peakDay} />
    </div>
  );
}
