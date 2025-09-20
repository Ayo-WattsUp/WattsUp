import { useState } from "react";
import { ToggleSwitch } from "../../components/atoms";
import UsageTitle from "../../components/molecules/UsageTitle";
import UsageButtons from "../../components/molecules/UsageButtons";
import HourlyChart from "../../components/molecules/HourlyChart";
import AppliancesButtons from "../../components/molecules/AppliancesButtons";
import ChartTotal from "../../components/molecules/ChartTotal";
import CardList from "../../components/organisms/CardList";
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
    <div style={{
      width: "360px",
      display: "flex",
      flexDirection: "column"
    }}>
      {/* 1. 토글 영역 - 60px 높이, 10px 패딩 */}
      <div style={{
        width: "360px",
        height: "60px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end"
      }}>
        <ToggleSwitch
          leftLabel="기간별"
          rightLabel="기기별"
          activeOption={viewMode}
          onToggle={setViewMode}
        />
      </div>

      {viewMode === "left" ? (
        <>
          {/* 2. 파워 유저 카드 영역 - 180px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "180px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            marginBottom: "10px"
          }}>
            <div style={{ width: "100%", height: "100%" }}>
              <UsageTitle />
            </div>
          </div>

          {/* 3. 캐러셀 피크 데이 영역 - 90px 높이, 좌우 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "90px",
            paddingLeft: "10px",
            paddingRight: "10px",
            backgroundColor: "transparent",
            display: "flex"
          }}>
            <UsageButtons />
          </div>

          {/* 4. 그래프 영역 - 315px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "300px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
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
        </>
      ) : (
        <>
          {/* 2. 기기 선택 버튼 영역 - 85px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "85px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center"
          }}>
            <AppliancesButtons />
          </div>

          {/* 3. 기기별 종합 분석 텍스트 영역 - 65px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "65px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start"
          }}>
            <div style={{
              fontSize: "24px",
              fontFamily: "Paperlogy-6SemiBold",
              fontWeight: "600",
              color: "#333",
              textAlign: "left"
            }}>
              기기별 종합 분석
            </div>
          </div>

          {/* 4. 기기별 종합 버튼 - 95px 높이, 좌우 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "95px",
            paddingLeft: "10px",
            paddingRight: "10px",
            backgroundColor: "transparent",
            display: "flex"
          }}>
            <UsageButtons />
          </div>

          {/* 5. 기기별 종합 차트 - 315px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "300px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
            display: "flex"
          }}>
            <ChartTotal />
          </div>

          {/* 3. 개별 기기 분석 텍스트 영역 - 65px 높이, 10px 패딩 */}
          <div style={{
            width: "360px",
            height: "65px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start"
          }}>
            <div style={{
              fontSize: "24px",
              fontFamily: "Paperlogy-6SemiBold",
              fontWeight: "600",
              color: "#333",
              textAlign: "left"
            }}>
              개별 기기 분석
            </div>
          </div>

          {/* 6. 개별 기기 분석 카드 리스트 영역 */}
          <div style={{
            width: "360px",
            padding: "10px",
            boxSizing: "border-box",
            backgroundColor: "transparent"
          }}>
            <CardList 
              deviceName="거실 세탁기" 
              hasAlert={false}
              onClick={() => console.log("거실 세탁기 클릭")}
            />
            <CardList 
              deviceName="노후 에어컨" 
              hasAlert={true}
              onClick={() => console.log("노후 에어컨 클릭")}
            />
          </div>
        </>
      )}
    </div>
  );
}