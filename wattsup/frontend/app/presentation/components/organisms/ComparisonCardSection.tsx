import CardTitle from "../atoms/CardTitle";
import DailyComparisonChart from "../atoms/DailyComparisonChart";

interface Props {
  icon: React.ReactNode;
  title: string;
  dateRange: string;
  currentCostInt: number;
  previousCostDisplay: number;
}

export default function ComparisonCardSection({
  icon,
  title,
  dateRange,
  currentCostInt,
  previousCostDisplay,
}: Props) {
  return (
    <div
      style={{
        height: "250px",
        padding: "10px 0",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ paddingLeft: "0", paddingRight: "0" }}>
        <CardTitle icon={icon} title={title} rightText={dateRange} />
      </div>
      <div style={{ flex: 1, marginTop: "10px" }}>
        <DailyComparisonChart
          currentMonth={[currentCostInt]}
          previousMonth={[previousCostDisplay]}
        />
      </div>
    </div>
  );
}
