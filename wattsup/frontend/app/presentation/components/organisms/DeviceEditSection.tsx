import React from "react";
import { Zap } from "lucide-react";
import SettingItem from "../molecules/SettingItem";

interface Device {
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
}

interface DeviceEditSectionProps {
  isExpanded: boolean;
  onToggle: () => void;
  devices?: Device[];
  devicesLoading?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
}

export default function DeviceEditSection({
  isExpanded,
  onToggle,
  devices = [],
  devicesLoading = false,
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

  // 카테고리 한글 변환
  const getCategoryKorean = (category: string) => {
    const categoryMap: { [key: string]: string } = {
      Washer: "세탁기",
      AirConditioner: "에어컨",
      Television: "TV",
      Dryer: "건조기",
      Refrigerator: "냉장고",
      Dishwasher: "식기세척기",
      Microwave: "전자레인지",
      Oven: "오븐",
    };
    return categoryMap[category] || category;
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
          {/* 로딩 상태 */}
          {devicesLoading && (
            <div style={{ textAlign: "center", padding: "20px" }}>
              기기 목록을 불러오는 중...
            </div>
          )}

          {/* 기기 목록 */}
          {!devicesLoading && devices.length > 0 && (
            <div>
              <h3
                style={{
                  marginBottom: "15px",
                  fontSize: "16px",
                  fontWeight: "bold",
                }}
              >
                연결된 기기 ({devices.length}개)
              </h3>
              {devices.map((device) => (
                <div
                  key={device.deviceId}
                  style={{
                    padding: "12px",
                    border: "1px solid #e0e0e0",
                    borderRadius: "8px",
                    marginBottom: "8px",
                    backgroundColor: "#f9f9f9",
                  }}
                >
                  <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                    {device.deviceName}
                  </div>
                  <div style={{ fontSize: "14px", color: "#666" }}>
                    {device.manufacturer} {device.modelName || ""}
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      color: "#888",
                      marginTop: "4px",
                    }}
                  >
                    카테고리: {getCategoryKorean(device.category)} | 출시년도:{" "}
                    {device.releaseYear || "정보 없음"}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 기기가 없는 경우 */}
          {!devicesLoading && devices.length === 0 && (
            <div
              style={{ textAlign: "center", padding: "20px", color: "#666" }}
            >
              등록된 기기가 없습니다.
              <br />
              기기를 등록해주세요.
            </div>
          )}

          {/* 버튼 영역 - 기기가 있을 때만 표시 */}
          {!devicesLoading && devices.length > 0 && (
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
          )}
        </div>
      )}
    </div>
  );
}
