import UsageTitle from "../../components/molecules/UsageTitle";

interface PeriodUsageTitleProps {
  baseDate: string;
  weeklyAnalysis?: { mostUsedDevice?: { name?: string } } | null;
}

export default function PeriodUsageTitle({
  baseDate,
  weeklyAnalysis,
}: PeriodUsageTitleProps) {
  return (
    <UsageTitle
      baseDate={baseDate}
      mostUsedDevice={weeklyAnalysis?.mostUsedDevice?.name}
    />
  );
}
