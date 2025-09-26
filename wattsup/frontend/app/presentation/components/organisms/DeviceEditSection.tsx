import React, { useState } from "react";
import {
  Zap,
  Tv,
  Wind,
  Droplets,
  Refrigerator,
  ChefHat,
  Microwave,
  Flame,
  AirVent,
} from "lucide-react";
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
  onSave?: (
    updatedDevices: { deviceId: number; releaseYear: string }[]
  ) => void;
  onCancel?: () => void;
  devicesUpdating?: boolean;
}

export default function DeviceEditSection({
  isExpanded,
  onToggle,
  devices = [],
  devicesLoading = false,
  onSave,
  onCancel,
  devicesUpdating = false,
}: DeviceEditSectionProps) {
  // 각 기기의 년도 입력 상태 관리
  const [yearInputs, setYearInputs] = useState<{ [key: number]: string }>({});
  const [yearErrors, setYearErrors] = useState<{ [key: number]: string }>({});

  const handleSave = () => {
    // 변경된 기기들만 필터링
    const updatedDevices = devices
      .filter((device) => {
        const currentInput = yearInputs[device.deviceId];
        const originalYear = device.releaseYear;
        return currentInput && currentInput !== originalYear;
      })
      .map((device) => ({
        deviceId: device.deviceId,
        releaseYear: yearInputs[device.deviceId],
      }));

    if (updatedDevices.length === 0) {
      alert("변경된 기기가 없습니다.");
      return;
    }

    onSave?.(updatedDevices);
  };

  const handleCancel = () => {
    onCancel?.();
  };

  // 카테고리별 아이콘 매핑
  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: React.ReactNode } = {
      Television: <Tv size={24} color="#4A89FF" />,
      Dryer: <Wind size={24} color="#4A89FF" />,
      Washer: <Droplets size={24} color="#4A89FF" />,
      Refrigerator: <Refrigerator size={24} color="#4A89FF" />,
      Dishwasher: <ChefHat size={24} color="#4A89FF" />,
      Microwave: <Microwave size={24} color="#4A89FF" />,
      Oven: <Flame size={24} color="#4A89FF" />,
      AirConditioner: <AirVent size={24} color="#4A89FF" />,
    };
    return iconMap[category] || <Zap size={24} color="#4A89FF" />;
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

  // 년도 입력 핸들러
  const handleYearChange = (deviceId: number, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, "");
    setYearInputs((prev) => ({ ...prev, [deviceId]: numericValue }));

    // 유효성 검사
    if (numericValue) {
      const year = parseInt(numericValue);
      const currentYear = new Date().getFullYear();

      if (year < 2012 || year > currentYear) {
        setYearErrors((prev) => ({
          ...prev,
          [deviceId]: `올바른 년도를 입력해주세요. (2012 ~ ${currentYear})`,
        }));
      } else {
        setYearErrors((prev) => ({ ...prev, [deviceId]: "" }));
      }
    } else {
      setYearErrors((prev) => ({ ...prev, [deviceId]: "" }));
    }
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
            <div
              style={{
                textAlign: "center",
                padding: "20px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "#666",
              }}
            >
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
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                  color: "#333",
                }}
              >
                연결된 기기 ({devices.length}개)
              </h3>
              {devices.map((device) => (
                <div
                  key={device.deviceId}
                  style={{
                    padding: "16px",
                    border: "1px solid #E0E0E0",
                    borderRadius: "12px",
                    marginBottom: "12px",
                    backgroundColor: "white",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      marginBottom: "12px",
                    }}
                  >
                    <div
                      style={{
                        marginRight: "12px",
                        width: "48px",
                        height: "48px",
                        borderRadius: "50%",
                        backgroundColor: "#E3F2FD",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {getCategoryIcon(device.category)}
                    </div>
                    <div>
                      <div
                        style={{
                          fontWeight: "bold",
                          fontSize: "16px",
                          fontFamily: "Paperlogy-6SemiBold, sans-serif",
                          color: "#333",
                          marginBottom: "4px",
                        }}
                      >
                        {device.deviceName}
                      </div>
                      <div
                        style={{
                          fontSize: "14px",
                          color: "#666",
                          fontFamily: "Paperlogy-4Regular, sans-serif",
                        }}
                      >
                        {getCategoryKorean(device.category)}
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "12px" }}>
                    <label
                      style={{
                        display: "block",
                        fontSize: "14px",
                        color: "#333",
                        fontFamily: "Paperlogy-5Medium, sans-serif",
                        marginBottom: "6px",
                      }}
                    >
                      구매연도
                    </label>
                    <input
                      type="text"
                      value={
                        yearInputs[device.deviceId] || device.releaseYear || ""
                      }
                      onChange={(e) =>
                        handleYearChange(device.deviceId, e.target.value)
                      }
                      placeholder="구매하신 연도를 입력해주세요."
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: yearErrors[device.deviceId]
                          ? "2px solid #ff4444"
                          : device.releaseYear
                            ? "2px solid #E0E0E0"
                            : "2px solid #4A89FF",
                        borderRadius: "8px",
                        fontSize: "14px",
                        fontFamily: "Paperlogy-4Regular, sans-serif",
                        backgroundColor: "white",
                        outline: "none",
                        transition: "border-color 0.2s ease",
                      }}
                    />
                    {yearErrors[device.deviceId] && (
                      <div
                        style={{
                          color: "#ff4444",
                          fontSize: "12px",
                          marginTop: "4px",
                          fontFamily: "Paperlogy-4Regular, sans-serif",
                        }}
                      >
                        {yearErrors[device.deviceId]}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 기기가 없는 경우 */}
          {!devicesLoading && devices.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "20px",
                color: "#666",
                fontFamily: "Paperlogy-4Regular, sans-serif",
              }}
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
                  backgroundColor: devicesUpdating ? "#ccc" : "#4A89FF",
                  border: "none",
                  borderRadius: "16px",
                  color: "white",
                  fontSize: "16px",
                  fontFamily: "Paperlogy-6SemiBold, sans-serif",
                  cursor: devicesUpdating ? "not-allowed" : "pointer",
                  transition: "all 0.2s ease",
                }}
                onClick={handleSave}
                disabled={devicesUpdating}
                onMouseDown={(e) => {
                  if (!devicesUpdating) {
                    e.currentTarget.style.transform = "scale(0.98)";
                  }
                }}
                onMouseUp={(e) => {
                  if (!devicesUpdating) {
                    e.currentTarget.style.transform = "scale(1)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!devicesUpdating) {
                    e.currentTarget.style.transform = "scale(1)";
                  }
                }}
              >
                {devicesUpdating ? "저장 중..." : "저장"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
