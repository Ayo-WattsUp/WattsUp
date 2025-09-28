import React from "react";
import { TrendingUpDown } from "lucide-react";
import CardTitle from "../atoms/CardTitle";
import DailyComparisonChart from "../atoms/DailyComparisonChart";

interface MonthlyComparisonCardProps {
  title: string;
  dateRange: string;
  currentCostInt: number;
  previousCostDisplay: number;
}

const MonthlyComparisonCard: React.FC<MonthlyComparisonCardProps> = ({
  title,
  dateRange,
  currentCostInt,
  previousCostDisplay,
}) => {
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
        <CardTitle
          icon={<TrendingUpDown size={22} color="white" />}
          title={title}
          rightText={dateRange}
        />
      </div>

      <div style={{ flex: 1, marginTop: "10px" }}>
        <DailyComparisonChart
          currentMonth={[currentCostInt]}
          previousMonth={[previousCostDisplay]}
        />
      </div>
    </div>
  );
};

export default MonthlyComparisonCard;
