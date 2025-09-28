import { useState } from "react";
import type { DeviceInfo } from "../../../features/home/domain/types";
import { AirConditioner } from "./AirConditioner";
import { Television } from "./Television";
import { Dryer } from "./Dryer";
import { WashingMachine } from "./WashingMachine";
import { Refrigerator } from "./Refrigerator";
import CountingNumber from "../atoms/CountingNumber";

// DeviceInfo 타입을 도메인 공용 타입으로 통합

interface LayoutGridProps {
  deviceData?: Record<string, DeviceInfo>;
  costData?: {
    totalEnergyKwh: number;
    estimatedCost: number;
    deviceCount: number;
  };
}

export default function LayoutGrid({ deviceData, costData }: LayoutGridProps) {
  // 컴포넌트 매핑 함수
  const getDeviceComponent = (deviceType: string, deviceInfo: DeviceInfo) => {
    const componentMap: Record<string, React.JSX.Element> = {
      airConditioner: (
        <AirConditioner isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />
      ),
      television: (
        <Television isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />
      ),
      dryer: <Dryer isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
      washingMachine: (
        <WashingMachine isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />
      ),
      refrigerator: (
        <Refrigerator isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />
      ),
    };

    return componentMap[deviceType] || null;
  };

  // 에어컨 필터링 (고정 위치)
  const airConditioner = deviceData?.airConditioner;

  // 하단 영역 기기들 필터링 및 정렬 (에어컨 제외, TV 우선)
  const allBottomDevices = Object.entries(deviceData || {}).filter(
    ([type]) => type !== "airConditioner"
  );

  // TV를 첫 번째로, 나머지는 순서 유지
  const bottomDevices = [
    ...allBottomDevices.filter(([type]) => type === "television"),
    ...allBottomDevices.filter(([type]) => type !== "television"),
  ].slice(0, 3); // 최대 3개 기기만 표시

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        backgroundImage: "url(/images/room_bg.png)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        padding: "5px",
      }}
    >
      {/* 좌측 상단 - 에어컨 영역 (고정) */}
      {airConditioner && (
        <div
          style={{
            width: 190,
            height: 80,
            left: 0,
            top: 0,
            position: "absolute",
            padding: "5px",
            overflow: "visible",
          }}
        >
          {getDeviceComponent("airConditioner", airConditioner)}
        </div>
      )}

      {/* 우측 상단 - 실시간 예상 요금 */}
      <div
        style={{
          width: 150,
          height: 80,
          left: 190,
          top: 0,
          position: "absolute",
          padding: "8px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {costData && costData.deviceCount > 0 ? (
          <div
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.9)",
              borderRadius: "8px",
              padding: "8px",
              textAlign: "center",
              width: "100%",
              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
            }}
          >
            <div
              style={{ fontSize: "10px", color: "#666", marginBottom: "2px" }}
            >
              실시간 예상 요금
            </div>
            <div
              style={{
                fontSize: "14px",
                fontWeight: "bold",
                color: "#1A7CFF",
                marginBottom: "2px",
              }}
            >
              <CountingNumber
                value={costData.estimatedCost}
                duration={600}
                formatNumber={(num) => `${num.toFixed(2)}원`}
              />
            </div>
            <div style={{ fontSize: "9px", color: "#888" }}>
              {costData.totalEnergyKwh} kWh
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: "rgba(255, 255, 255, 0.7)",
              borderRadius: "8px",
              padding: "8px",
              textAlign: "center",
              fontSize: "10px",
              color: "#999",
            }}
          >
            전력 데이터 수집 중...
          </div>
        )}
      </div>

      {/* 하단 영역 - 동적 기기 배치 */}
      <div
        style={{
          width: 340,
          height: 180,
          left: 0,
          top: 80,
          position: "absolute",
          overflow: "hidden",
          paddingBottom: "10px",
        }}
      >
        {bottomDevices.map(([deviceType, deviceInfo], index) => {
          const deviceWidths = [120, 105, 105]; // 첫 번째 기기가 더 넓음
          const devicePositions = [0, 120, 225]; // left 위치값들

          return (
            <div
              key={deviceType}
              style={{
                width: deviceWidths[index] || 105,
                height: 220,
                left:
                  devicePositions[index] !== undefined
                    ? devicePositions[index]
                    : 120 + index * 105,
                top: -20,
                position: "absolute",
                padding: "5px",
              }}
            >
              {getDeviceComponent(deviceType, deviceInfo)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
