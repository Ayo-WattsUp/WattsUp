import { TitleText } from "../atoms";
import AppliancesButtons from "../molecules/AppliancesButtons";
import UsageButtons from "../molecules/UsageButtons";
import ChartWeeklyPower from "../molecules/ChartWeeklyPower";

export default function PatternAppliances() {
  return (
    <div>
      {/* 1. 기기 선택 원형 버튼들 */}
      <AppliancesButtons devices={[]} />

      {/* 2. 기기별 종합 분석 타이틀 */}
      <TitleText text="기기별 종합 분석" />

      {/* 3. 사용량 통계 버튼들 */}
      <UsageButtons />

      {/* 4. 기기별 전력 사용량 차트 */}
      <ChartWeeklyPower />
    </div>
  );
}
