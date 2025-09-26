import React from "react";
import { Droplets, AirVent, Tv, Wind, Refrigerator } from "lucide-react";

interface ApplianceButtonProps {
  label: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
}

const ApplianceButton = ({
  icon,
  isSelected,
  onClick,
}: ApplianceButtonProps) => (
  <button
    onClick={onClick}
    style={{
      width: "65px",
      height: "65px",
      borderRadius: "50%",
      backgroundColor: isSelected ? "#2196F3" : "white", // 선택시 파란색, 기본 흰색
      border: "none", // 테두리 없음
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "0px",
      cursor: "pointer",
      transition: "all 0.2s ease",
      boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)", // 살짝 그림자 추가
      transform: "none", // transform 제거로 잘림 방지
      flexShrink: 0,
    }}
  >
    {icon}
  </button>
);

interface AppliancesButtonsProps {
  devices: Array<{
    deviceId: number;
    userId: number;
    productId: string | null;
    stDeviceId: string;
    deviceName: string;
    modelName: string | null;
    manufacturer: string;
    releaseYear: string | null;
    category: string;
    createdAt: string;
  }>;
  selectedDeviceId?: number;
  onDeviceSelect?: (deviceId: number) => void;
  loading?: boolean;
}

export default function AppliancesButtons({
  devices,
  selectedDeviceId,
  onDeviceSelect,
  loading = false,
}: AppliancesButtonsProps) {
  const getApplianceIcon = (category: string, isSelected: boolean) => {
    const iconColor = isSelected ? "white" : "#2196F3";
    const iconSize = 32;

    switch (category) {
      case "Washer":
        return <Droplets size={iconSize} color={iconColor} />;
      case "AirConditioner":
        return <AirVent size={iconSize} color={iconColor} />;
      case "Television":
        return <Tv size={iconSize} color={iconColor} />;
      case "Dryer":
        return <Wind size={iconSize} color={iconColor} />;
      case "Refrigerator":
        return <Refrigerator size={iconSize} color={iconColor} />;
      default:
        return <Refrigerator size={iconSize} color={iconColor} />;
    }
  };

  // API에서 받은 실제 기기 데이터 사용
  const appliances = devices.map((device) => ({
    deviceId: device.deviceId,
    deviceName: device.deviceName,
    category: device.category,
  }));

  // 기기 개수가 0일 때 빈 상태 표시
  if (appliances.length === 0) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "85px",
          padding: "10px",
          color: "#6b7280",
          fontSize: "14px",
          fontFamily: "Paperlogy-4Regular",
        }}
      >
        등록된 기기가 없습니다
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        justifyContent: appliances.length <= 4 ? "space-between" : "flex-start",
        alignItems: "center",
        width: "100%",
        minHeight: "85px", // 고정 높이로 변경하여 잘림 방지
        padding: "10px", // 상하 패딩 추가
        gap: "10px", // 기기 간 간격 추가
        overflowX: appliances.length > 4 ? "auto" : "visible", // 5개 이상일 때 가로 스크롤
        overflowY: "hidden",
        scrollbarWidth: "thin", // Firefox
        scrollbarColor: "#BBDEFB #E3F2FD", // Firefox 스크롤바 색상
      }}
    >
      {appliances.map((appliance) => (
        <ApplianceButton
          key={appliance.deviceId}
          label={appliance.deviceName}
          icon={getApplianceIcon(
            appliance.category,
            selectedDeviceId === appliance.deviceId
          )}
          isSelected={selectedDeviceId === appliance.deviceId}
          onClick={() => onDeviceSelect?.(appliance.deviceId)}
        />
      ))}

      {/* 커스텀 스크롤바 스타일 (Webkit 기반 브라우저) */}
      <style>
        {`
          div::-webkit-scrollbar {
            height: 6px;
          }
          div::-webkit-scrollbar-track {
            background: #E3F2FD;
            border-radius: 3px;
          }
          div::-webkit-scrollbar-thumb {
            background: #BBDEFB;
            border-radius: 3px;
          }
          div::-webkit-scrollbar-thumb:hover {
            background: #90CAF9;
          }
        `}
      </style>
    </div>
  );
}
