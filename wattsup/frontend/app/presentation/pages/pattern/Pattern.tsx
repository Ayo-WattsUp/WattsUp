import { useState } from "react";
import UsageTitle from "../../components/organisms/UsageTitle";
import UsageButtons from "../../components/organisms/UsageButtons";
import HourlyChart from "../../components/organisms/HourlyChart";
import { ToggleSwitch } from "../../components/atoms";
import {
  monthlyDailyCumulativeData,
  currentMonthInfo,
} from "../../../shared/data/mockData";

export default function ConsumptionPattern() {
  // 토글 스위치 상태 관리
  const [viewMode, setViewMode] = useState<"left" | "right">("left");

  // 최대 사용량 계산 (실제 + 예측 중 최대값)
  const maxUsage = Math.max(
    ...monthlyDailyCumulativeData.map((d) =>
      Math.max(d.actualUsage || 0, d.predictedUsage || 0)
    )
  );

  return (
    <div>
      {/* 토글 스위치 - 가장 위 오른쪽에 배치 */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          margin: "16px",
          marginBottom: "8px",
        }}
      >
        <ToggleSwitch
          leftLabel="기간별"
          rightLabel="기기별"
          activeOption={viewMode}
          onToggle={setViewMode}
        />
      </div>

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
