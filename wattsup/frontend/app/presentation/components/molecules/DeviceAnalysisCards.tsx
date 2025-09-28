import React from "react";
import CardList from "../organisms/CardList";

interface Device {
  deviceId: number;
  deviceName: string;
  category: string;
  hasAlert?: boolean;
}

interface DevicePatternData {
  weeklyAverageHours: number;
  mostUsedDay: { day: string; usage: number };
  efficiency: string;
  peakTime: string;
}

interface DeviceAnalysisCardsProps {
  devices: Device[];
  devicePatternDataMap?: Map<number, DevicePatternData>;
  onDeviceClick?: (deviceId: number, deviceName: string) => void;
}

export default function DeviceAnalysisCards({
  devices,
  devicePatternDataMap,
  onDeviceClick,
}: DeviceAnalysisCardsProps) {
  if (devices.length === 0) {
    return (
      <div
        style={{
          width: "360px",
          height: "200px",
          padding: "10px",
          boxSizing: "border-box",
          backgroundColor: "transparent",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontSize: "18px",
            fontFamily: "Paperlogy-4Regular",
            fontWeight: "400",
            color: "#6b7280",
            textAlign: "center",
          }}
        >
          기기를 등록해주세요
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        padding: "10px 20px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      {devices.map((device) => (
        <CardList
          key={device.deviceId}
          deviceName={device.deviceName}
          hasAlert={device.hasAlert || false}
          deviceId={device.deviceId}
          category={device.category}
          isSingleDevice={devices.length === 1}
          devicePatternData={devicePatternDataMap?.get(device.deviceId)}
          onClick={() => onDeviceClick?.(device.deviceId, device.deviceName)}
        />
      ))}
    </div>
  );
}
