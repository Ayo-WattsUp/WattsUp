import React, { useState } from "react";
import { Refrigerator, AirVent, WashingMachine, Monitor } from "lucide-react";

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
      backgroundColor: isSelected ? "#8B5FE8" : "white",
      border: "2px solid #e5e7eb",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "0px",
      cursor: "pointer",
      transition: "all 0.2s ease",
      boxShadow: isSelected
        ? "0 4px 12px rgba(139, 95, 232, 0.3)"
        : "0 2px 8px rgba(0, 0, 0, 0.1)",
      transform: isSelected ? "translateY(-2px)" : "none",
      flexShrink: 0,
    }}
    onMouseEnter={(e) => {
      if (!isSelected) {
        e.currentTarget.style.backgroundColor = "#f8fafc";
        e.currentTarget.style.transform = "translateY(-1px)";
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.15)";
      }
    }}
    onMouseLeave={(e) => {
      if (!isSelected) {
        e.currentTarget.style.backgroundColor = "white";
        e.currentTarget.style.transform = "none";
        e.currentTarget.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.1)";
      }
    }}
  >
    {icon}
  </button>
);

interface AppliancesButtonsProps {
  selectedAppliance?: string;
  onApplianceSelect?: (appliance: string) => void;
}

export default function AppliancesButtons({
  selectedAppliance = "냉장고",
  onApplianceSelect
}: AppliancesButtonsProps) {

  const getApplianceIcon = (label: string, isSelected: boolean) => {
    const iconColor = isSelected ? "white" : "#374151";
    const iconSize = 32;

    switch (label) {
      case "냉장고":
        return <Refrigerator size={iconSize} color={iconColor} />;
      case "에어컨":
        return <AirVent size={iconSize} color={iconColor} />;
      case "세탁기":
        return <WashingMachine size={iconSize} color={iconColor} />;
      case "TV":
        return <Monitor size={iconSize} color={iconColor} />;
      default:
        return <Refrigerator size={iconSize} color={iconColor} />;
    }
  };

  const appliances = [
    { label: "냉장고" },
    { label: "에어컨" },
    { label: "세탁기" },
    { label: "TV" },
  ];

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: "100%",
        padding: "0 10px",
      }}
    >
      {appliances.map((appliance) => (
        <ApplianceButton
          key={appliance.label}
          label={appliance.label}
          icon={getApplianceIcon(
            appliance.label,
            selectedAppliance === appliance.label
          )}
          isSelected={selectedAppliance === appliance.label}
          onClick={() => onApplianceSelect?.(appliance.label)}
        />
      ))}
    </div>
  );
}
