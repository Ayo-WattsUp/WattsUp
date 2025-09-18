import { useState } from "react";
import { ToggleSwitch } from "../../components/atoms";
import PatternPeriod from "../../components/organisms/PatternPeriod";
import PatternAppliances from "../../components/organisms/PatternAppliances";

export default function ConsumptionPattern() {
  // 토글 스위치 상태 관리
  const [viewMode, setViewMode] = useState<"left" | "right">("left");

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

      {/* 토글 스위치 상태에 따른 컴포넌트 렌더링 */}
      {viewMode === "left" ? <PatternPeriod /> : <PatternAppliances />}
    </div>
  );
}
