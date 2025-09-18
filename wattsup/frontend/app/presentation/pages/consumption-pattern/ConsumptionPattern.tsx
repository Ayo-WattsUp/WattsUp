import PowerUsageSummary from "../../components/organisms/PowerUsageSummary";
import HourlyPowerChart from "../../components/organisms/HourlyPowerChart";
import PowerUsageDetails from "../../components/organisms/PowerUsageDetails";
import {
  hourlyPowerData,
  powerUsageSummary,
  peakOffPeakData,
} from "../../../shared/data/mockData";

export default function ConsumptionPattern() {
  const maxUsage = Math.max(...hourlyPowerData.map((d) => d.usage));

  return (
    <div>   
      {/* 전력 사용량 요약 */}
      <PowerUsageSummary
        currentUsage={powerUsageSummary.currentUsage}
        previousUsage={powerUsageSummary.previousUsage}
        unit={powerUsageSummary.unit}
        period={powerUsageSummary.period}
      />

      {/* 시간대별 전력 사용량 차트 */}
      <HourlyPowerChart
        data={hourlyPowerData}
        unit={powerUsageSummary.unit}
        maxUsage={maxUsage}
      />

      {/* 전력 사용량 상세 정보 */}
      <PowerUsageDetails
        peakHours={peakOffPeakData.peakHours}
        offPeakHours={peakOffPeakData.offPeakHours}
        totalCost={peakOffPeakData.totalCost}
        averageDailyUsage={peakOffPeakData.averageDailyUsage}
        unit={powerUsageSummary.unit}
      />
    </div>
  );
}
