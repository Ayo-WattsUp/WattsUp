import UsageTitle from "../../components/organisms/UsageTitle";
import UsageButtons from "../../components/organisms/UsageButtons";
import HourlyChart from "../../components/organisms/HourlyChart";
import {
  hourlyPowerData,
  powerUsageSummary,
} from "../../../shared/data/mockData";

export default function ConsumptionPattern() {
  const maxUsage = Math.max(...hourlyPowerData.map((d) => d.usage));

  return (
    <div>
      {/* 1. 사용자 칭호 */}
      <UsageTitle />

      {/* 2. 사용량 통계 버튼들 */}
      <UsageButtons />

      {/* 3. 시간대별 전력 사용량 차트 */}
      <HourlyChart
        data={hourlyPowerData}
        unit={powerUsageSummary.unit}
        maxUsage={maxUsage}
      />
    </div>
  );
}
