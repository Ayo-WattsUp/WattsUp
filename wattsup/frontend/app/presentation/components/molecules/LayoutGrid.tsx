import { useState } from 'react';
import { AirConditioner } from './AirConditioner';
import { Television } from './Television';
import { Refrigerator } from './Refrigerator';
import { WashingMachine } from './WashingMachine';

interface LayoutGridProps {
  deviceData?: {
    airConditioner?: {
      isOn: boolean;
      onToggle: () => void;
    };
    television?: {
      isOn: boolean;
      onToggle: () => void;
    };
    refrigerator?: {
      isOn: boolean;
      onToggle: () => void;
    };
    washingMachine?: {
      isOn: boolean;
      onToggle: () => void;
    };
  };
}

export default function LayoutGrid({ deviceData }: LayoutGridProps) {
  const [isAcOn, setIsAcOn] = useState(deviceData?.airConditioner?.isOn || false);
  const [isTvOn, setIsTvOn] = useState(deviceData?.television?.isOn || false);
  const [isRefrigeratorOn, setIsRefrigeratorOn] = useState(deviceData?.refrigerator?.isOn ?? false); // 냉장고 꺼진 상태로 테스트
  const [isWashingMachineOn, setIsWashingMachineOn] = useState(deviceData?.washingMachine?.isOn ?? true); // 세탁기 작동 중으로 테스트

  const handleAcToggle = () => {
    if (deviceData?.airConditioner?.onToggle) {
      deviceData.airConditioner.onToggle();
    } else {
      setIsAcOn(!isAcOn);
    }
  };

  const handleTvToggle = () => {
    if (deviceData?.television?.onToggle) {
      deviceData.television.onToggle();
    } else {
      setIsTvOn(!isTvOn);
    }
  };

  const handleRefrigeratorToggle = () => {
    if (deviceData?.refrigerator?.onToggle) {
      deviceData.refrigerator.onToggle();
    } else {
      setIsRefrigeratorOn(!isRefrigeratorOn);
    }
  };

  const handleWashingMachineToggle = () => {
    if (deviceData?.washingMachine?.onToggle) {
      deviceData.washingMachine.onToggle();
    } else {
      setIsWashingMachineOn(!isWashingMachineOn);
    }
  };

  return (
    <div style={{width: '100%', height: '100%', position: 'relative', backgroundImage: 'url(/images/room_bg.png)', backgroundSize: 'cover', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', padding: '5px'}}>
      {/* 좌측 상단 - 에어컨 컴포넌트 */}
      <div style={{width: 190, height: 60, left: 0, top: 0, position: 'absolute', padding: '5px', overflow: 'visible'}}>
        <AirConditioner isOn={deviceData?.airConditioner?.isOn ?? isAcOn} onToggle={handleAcToggle} />
      </div>

      {/* 우측 상단 */}
      <div style={{width: 150, height: 60, left: 190, top: 0, position: 'absolute'}} />

      {/* 하단 영역 */}
      <div style={{width: 340, height: 220, left: 0, top: 60, position: 'absolute', overflow: 'hidden'}}>
        {/* TV 영역 - 줄임 */}
        <div style={{width: 120, height: 220, left: 0, top: 0, position: 'absolute', padding: '5px'}}>
          <Television isOn={deviceData?.television?.isOn ?? isTvOn} onToggle={handleTvToggle} />
        </div>
        {/* 세탁기 영역 - 중간 */}
        <div style={{width: 105, height: 220, left: 120, top: 0, position: 'absolute', padding: '5px'}}>
          <WashingMachine isOn={deviceData?.washingMachine?.isOn ?? isWashingMachineOn} onToggle={handleWashingMachineToggle} />
        </div>
        {/* 냉장고 영역 - 오른쪽 */}
        <div style={{width: 105, height: 220, left: 225, top: 0, position: 'absolute', padding: '5px'}}>
          <Refrigerator isOn={deviceData?.refrigerator?.isOn ?? isRefrigeratorOn} onToggle={handleRefrigeratorToggle} />
        </div>
      </div>
    </div>
  );
}