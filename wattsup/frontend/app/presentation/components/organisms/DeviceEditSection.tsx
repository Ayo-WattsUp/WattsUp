import React from "react";
import { Zap } from "lucide-react";
import SettingItem from "../molecules/SettingItem";
import DeviceItem from "../molecules/DeviceItem";

interface DeviceEditSectionProps {
  isExpanded: boolean;
  onToggle: () => void;
  devices?: Array<{
    name: string;
    year?: string;
  }>;
  onYearChange?: (deviceIndex: number, year: string) => void;
  onSave?: () => void;
  onCancel?: () => void;
}

export default function DeviceEditSection({
  isExpanded,
  onToggle,
  devices = [
    { name: "삼성 냉장고 RT62K7030SL" },
    { name: "LG 세탁기 F21VD8" },
    { name: "삼성 에어컨 AR12TXCAAWK" },
  ],
  onYearChange,
  onSave,
  onCancel,
}: DeviceEditSectionProps) {
  const handleSave = () => {
    alert("기기 정보가 저장되었습니다.");
    onSave?.();
  };

  const handleCancel = () => {
    onCancel?.();
  };

  return (
    <div
      style={{
        height: isExpanded ? "auto" : "65px",
        marginTop: "10px",
        marginBottom: "10px",
        padding: "10px",
        boxSizing: "border-box",
        transition: "height 0.3s ease",
        overflow: "hidden",
      }}
    >
      <SettingItem
        icon={<Zap size={24} color="black" />}
        text="기기 정보 수정"
        onClick={onToggle}
        isExpanded={isExpanded}
      />
      {isExpanded && (
        <div style={{ marginTop: "20px", color: "black" }}>
          {/* 기기 목록 */}
          {devices.map((device, index) => (
            <DeviceItem
              key={index}
              deviceName={device.name}
              onYearChange={(year) => onYearChange?.(index, year)}
            />
          ))}

          {/* 버튼 영역 */}
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              marginTop: "25px",
              padding: "0 10px",
            }}
          >
            <button
              style={{
                flex: 1,
                height: "50px",
                backgroundColor: "white",
                border: "2px solid #4A89FF",
                borderRadius: "16px",
                color: "#4A89FF",
                fontSize: "16px",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onClick={handleCancel}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = "scale(0.98)";
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              취소
            </button>
            <button
              style={{
                flex: 1,
                height: "50px",
                backgroundColor: "#4A89FF",
                border: "none",
                borderRadius: "16px",
                color: "white",
                fontSize: "16px",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onClick={handleSave}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = "scale(0.98)";
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              저장
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
