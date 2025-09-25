import { useState } from 'react';
import { AirConditioner } from './AirConditioner';
import { Television } from './Television';
import { Dryer } from './Dryer';
import { WashingMachine } from './WashingMachine';
import { Refrigerator } from './Refrigerator';

interface DeviceInfo {
  isOn: boolean;
  onToggle: () => void;
  deviceInfo?: {
    deviceId: number;
    stDeviceId: string;
    deviceName: string;
    category: string;
    manufacturer: string;
  };
}

interface LayoutGridProps {
  deviceData?: Record<string, DeviceInfo>;
}

export default function LayoutGrid({ deviceData }: LayoutGridProps) {
  // 컴포넌트 매핑 함수
  const getDeviceComponent = (deviceType: string, deviceInfo: DeviceInfo) => {
    console.log(`🔍 컴포넌트 매핑 시도: ${deviceType}`);

    const componentMap: Record<string, React.JSX.Element> = {
      airConditioner: <AirConditioner isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
      television: <Television isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
      dryer: <Dryer isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
      washingMachine: <WashingMachine isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
      refrigerator: <Refrigerator isOn={deviceInfo.isOn} onToggle={deviceInfo.onToggle} />,
    };

    const component = componentMap[deviceType] || null;
    console.log(`🔍 ${deviceType} → 컴포넌트:`, component ? '존재' : 'null');

    return component;
  };

  // 에어컨 필터링 (고정 위치)
  const airConditioner = deviceData?.airConditioner;

  // 하단 영역 기기들 필터링 및 정렬 (에어컨 제외, TV 우선)
  const allBottomDevices = Object.entries(deviceData || {})
    .filter(([type]) => type !== 'airConditioner');

  // TV를 첫 번째로, 나머지는 순서 유지
  const bottomDevices = [
    ...allBottomDevices.filter(([type]) => type === 'television'),
    ...allBottomDevices.filter(([type]) => type !== 'television')
  ].slice(0, 3); // 최대 3개 기기만 표시

  console.log("📍 하단 기기 배치 순서:", bottomDevices.map(([type], index) => `${index}: ${type}`));

  return (
    <div style={{width: '100%', height: '100%', position: 'relative', backgroundImage: 'url(/images/room_bg.png)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', padding: '5px'}}>
      {/* 좌측 상단 - 에어컨 영역 (고정) */}
      {airConditioner && (
        <div style={{width: 190, height: 80, left: 0, top: 0, position: 'absolute', padding: '5px', overflow: 'visible'}}>
          {getDeviceComponent('airConditioner', airConditioner)}
        </div>
      )}

      {/* 우측 상단 - 빈 공간 */}
      <div style={{width: 150, height: 80, left: 190, top: 0, position: 'absolute'}} />

      {/* 하단 영역 - 동적 기기 배치 */}
      <div style={{width: 340, height: 180, left: 0, top: 80, position: 'absolute', overflow: 'hidden', paddingBottom: '10px'}}>
        {bottomDevices.map(([deviceType, deviceInfo], index) => {
          const deviceWidths = [120, 105, 105]; // 첫 번째 기기가 더 넓음
          const devicePositions = [0, 120, 225]; // left 위치값들

          console.log(`📍 ${deviceType} 기기 위치: left=${devicePositions[index]}, width=${deviceWidths[index]}`);

          return (
            <div
              key={deviceType}
              style={{
                width: deviceWidths[index] || 105,
                height: 220,
                left: devicePositions[index] !== undefined ? devicePositions[index] : (120 + index * 105),
                top: -20,
                position: 'absolute',
                padding: '5px'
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