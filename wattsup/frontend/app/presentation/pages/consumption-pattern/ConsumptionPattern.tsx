import UsageTitle from "../../components/molecules/UsageTitle";
import UsageButtons from "../../components/molecules/UsageButtons";
import HourlyChart from "../../components/molecules/HourlyChart";
import {
  monthlyDailyCumulativeData,
  currentMonthInfo,
} from "../../../shared/data/mockData";

export default function ConsumptionPattern() {
  // 최대 사용량 계산 (실제 + 예측 중 최대값)
  const maxUsage = Math.max(
    ...monthlyDailyCumulativeData.map((d) =>
      Math.max(d.actualUsage || 0, d.predictedUsage || 0)
    )
  );

  return (
    <div>
      {/* 1. 사용자 칭호 */}
      <UsageTitle />

      {/* 2. 사용량 통계 버튼들 */}
      <UsageButtons />

      {/* 3. 월별 누적 전력 사용량 차트 */}
      <HourlyChart
        data={monthlyDailyCumulativeData}
        maxUsage={maxUsage}
        monthName={currentMonthInfo.monthName}
        today={currentMonthInfo.today}
      />
    </div>
  );
}
