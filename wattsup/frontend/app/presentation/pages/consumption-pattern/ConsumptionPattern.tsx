import { useState } from "react";
import UsageTitle from "../../components/molecules/UsageTitle";
import UsageButtons from "../../components/molecules/UsageButtons";
import HourlyChart from "../../components/molecules/HourlyChart";
import ToggleSwitch from "../../components/atoms/ToggleSwitch";
import {
  monthlyDailyCumulativeData,
  currentMonthInfo,
} from "../../../shared/data/mockData";

export default function ConsumptionPattern() {
  const [toggleOption, setToggleOption] = useState<"left" | "right">("left");

  // 최대 사용량 계산 (실제 + 예측 중 최대값)
  const maxUsage = Math.max(
    ...monthlyDailyCumulativeData.map((d) =>
      Math.max(d.actualUsage || 0, d.predictedUsage || 0)
    )
  );

  return (
    <div style={{
      width: "360px",
      height: "100vh",
      display: "flex",
      flexDirection: "column"
    }}>
      {/* 1. 토글 영역 - 80px 높이, 10px 패딩 */}
      <div style={{
        width: "360px",
        height: "80px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "#e3f2fd",
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
      }}>
        <ToggleSwitch
          leftLabel="기간별"
          rightLabel="기기별"
          activeOption={toggleOption}
          onToggle={setToggleOption}
        />
      </div>

      {/* 2. 파워 유저 카드 영역 - 140px 높이, 10px 패딩 */}
      <div style={{
        width: "360px",
        height: "140px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "#f3e5f5",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center"
      }}>
        <div style={{ width: "100%", height: "100%" }}>
          <UsageTitle />
        </div>
      </div>

      {/* 3. 캐러셀 피크 데이 영역 - 330px 높이, 10px 패딩 */}
      <div style={{
        width: "360px",
        height: "330px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "#e8f5e8",
        display: "flex",
        alignItems: "center"
      }}>
        <div style={{ width: "100%", height: "100%" }}>
          <UsageButtons />
        </div>
      </div>

      {/* 4. 그래프 영역 - 나머지 높이, 10px 패딩 */}
      <div style={{
        width: "360px",
        flex: 1,
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "#fff3e0",
        display: "flex"
      }}>
        <div style={{ width: "100%", height: "100%" }}>
          <HourlyChart
            data={monthlyDailyCumulativeData}
            maxUsage={maxUsage}
            monthName={currentMonthInfo.monthName}
            today={currentMonthInfo.today}
          />
        </div>
      </div>
    </div>
  );
}
