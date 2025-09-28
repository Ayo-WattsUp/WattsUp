import React from "react";
import { Droplets, AirVent, Tv, Wind, Refrigerator } from "lucide-react";

interface ApplianceButtonProps {
  label: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

const ApplianceButton = ({
  icon,
  isSelected,
  onClick,
  disabled = false,
}: ApplianceButtonProps) => (
  <button
    onClick={disabled ? undefined : onClick}
    disabled={disabled}
    style={{
      width: "65px",
      height: "65px",
      borderRadius: "50%",
      backgroundColor: disabled
        ? "#f3f4f6"
        : isSelected
          ? "rgb(28, 137, 255)"
          : "white",
      border: "none",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "0px",
      cursor: disabled ? "not-allowed" : "pointer",
      transition: "all 0.3s ease",
      boxShadow: disabled ? "none" : "0 2px 4px rgba(0, 0, 0, 0.1)",
      transform: "none",
      flexShrink: 0,
      opacity: disabled ? 0.5 : 1,
      // 브라우저 기본 효과 제거
      outline: "none",
      WebkitTapHighlightColor: "transparent",
      WebkitUserSelect: "none",
      MozUserSelect: "none",
      msUserSelect: "none",
      userSelect: "none",
      WebkitAppearance: "none",
      MozAppearance: "none",
      appearance: "none",
    }}
    onFocus={(e) => (e.target.style.outline = "none")}
    onMouseDown={(e) => e.preventDefault()}
  >
    {icon}
  </button>
);

interface AppliancesButtonsProps {
  devices: Array<{
    deviceId: number;
    userId: number;
    productId: number | null;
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
  const getApplianceIcon = (
    category: string,
    isSelected: boolean,
    disabled: boolean = false
  ) => {
    const iconColor = disabled
      ? "#9ca3af"
      : isSelected
        ? "white"
        : "rgb(28, 137, 255)";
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

  // 카테고리별로 기기 분류
  const categoryGroups = devices.reduce(
    (acc, device) => {
      const category = device.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push({
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        category: device.category,
      });
      return acc;
    },
    {} as Record<
      string,
      Array<{ deviceId: number; deviceName: string; category: string }>
    >
  );

  // 모든 카테고리 정의 (기기가 없어도 표시)
  const allCategories = [
    "AirConditioner",
    "Television",
    "Washer",
    "Dryer",
    "Refrigerator",
  ];

  // 카테고리별로 하나씩만 표시 (기기가 있으면 첫 번째 기기, 없으면 null)
  const appliances = allCategories.map((category) => ({
    category,
    device: categoryGroups[category]?.[0] || null, // 첫 번째 기기만 또는 null
  }));

  // 모든 카테고리에 기기가 없어도 버튼들을 표시 (회색으로)

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        minHeight: "85px",
        padding: "10px",
        gap: "10px",
      }}
    >
      {appliances.map(({ category, device }) => (
        <ApplianceButton
          key={category}
          label={device?.deviceName || category}
          icon={getApplianceIcon(
            category,
            device ? selectedDeviceId === device.deviceId : false,
            !device
          )}
          isSelected={device ? selectedDeviceId === device.deviceId : false}
          onClick={() => device && onDeviceSelect?.(device.deviceId)}
          disabled={!device}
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
