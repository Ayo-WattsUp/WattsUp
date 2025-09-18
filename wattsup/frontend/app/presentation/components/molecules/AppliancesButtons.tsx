import React, { useState } from "react";
import { Refrigerator, AirVent, WashingMachine, Monitor } from "lucide-react";

interface ApplianceButtonProps {
  label: string;
  icon: React.ReactNode;
  isSelected: boolean;
  onClick: () => void;
}

const ApplianceButton = ({
  label,
  icon,
  isSelected,
  onClick,
}: ApplianceButtonProps) => (
  <button
    onClick={onClick}
    style={{
      width: "60px",
      height: "60px",
      borderRadius: "50%",
      backgroundColor: isSelected ? "#8B5FE8" : "white",
      border: "2px solid #e5e7eb",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "4px",
      cursor: "pointer",
      transition: "all 0.2s ease",
      boxShadow: isSelected
        ? "0 4px 12px rgba(139, 95, 232, 0.3)"
        : "0 2px 8px rgba(0, 0, 0, 0.1)",
      transform: isSelected ? "translateY(-2px)" : "none",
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
    <div
      style={{
        marginBottom: "2px",
      }}
    >
      {icon}
    </div>
    <span
      style={{
        fontSize: "9px",
        fontWeight: "600",
        color: isSelected ? "white" : "#374151",
        textAlign: "center",
        lineHeight: 1.2,
      }}
    >
      {label}
    </span>
  </button>
);

export default function AppliancesButtons() {
  const [selectedAppliance, setSelectedAppliance] = useState("거실 냉장고");

  const getApplianceIcon = (label: string, isSelected: boolean) => {
    const iconColor = isSelected ? "white" : "#374151";
    const iconSize = 24;

    switch (label) {
      case "거실 냉장고":
        return <Refrigerator size={iconSize} color={iconColor} />;
      case "안방 에어컨":
        return <AirVent size={iconSize} color={iconColor} />;
      case "세탁기":
        return <WashingMachine size={iconSize} color={iconColor} />;
      case "거실 TV":
        return <Monitor size={iconSize} color={iconColor} />;
      default:
        return <Refrigerator size={iconSize} color={iconColor} />;
    }
  };

  const appliances = [
    { label: "거실 냉장고" },
    { label: "안방 에어컨" },
    { label: "세탁기" },
    { label: "거실 TV" },
  ];

  return (
    <div style={{ margin: "16px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "10px",
          padding: "10px 0",
          flexWrap: "wrap",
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
            onClick={() => setSelectedAppliance(appliance.label)}
          />
        ))}
      </div>
    </div>
  );
}
