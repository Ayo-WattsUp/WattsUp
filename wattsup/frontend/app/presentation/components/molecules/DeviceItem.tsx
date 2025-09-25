import React from "react";

interface DeviceItemProps {
  deviceName: string;
  onYearChange?: (year: string) => void;
  placeholder?: string;
}

export default function DeviceItem({
  deviceName,
  onYearChange,
  placeholder = "구매년도를 입력해주세요",
}: DeviceItemProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const target = e.target;
    const value = target.value;

    // 4자리 숫자만 허용
    if (value.length > 4) {
      target.value = value.slice(0, 4);
    }
    // 숫자가 아닌 문자 제거
    target.value = value.replace(/[^0-9]/g, "");

    onYearChange?.(target.value);
  };

  return (
    <div
      style={{
        backgroundColor: "#F9FAFB",
        borderRadius: "20px",
        padding: "15px",
        marginBottom: "15px",
      }}
    >
      {/* 기기 정보 상단 */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: "15px",
        }}
      >
        {/* 기기 아이콘 */}
        <div
          style={{
            width: "80px",
            height: "80px",
            backgroundColor: "#E0EAFC",
            borderRadius: "15px",
            marginTop: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: "28px" }}>📱</span>
        </div>

        {/* 기기 정보 */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            flex: 1,
          }}
        >
          {/* 기기명 표시 */}
          <div
            style={{
              fontSize: "16px",
              fontFamily: "Paperlogy-5Medium, sans-serif",
              color: "#333",
              padding: "8px 4px",
              marginTop: "6px",
            }}
          >
            {deviceName}
          </div>

          {/* 년도 입력 */}
          <input
            type="number"
            placeholder={placeholder}
            min="1970"
            max="2025"
            maxLength={4}
            style={{
              width: "100%",
              height: "40px",
              backgroundColor: "#F8F9FA",
              border: "2px solid #E9ECEF",
              borderRadius: "12px",
              padding: "0 12px",
              fontSize: "16px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              color: "#333",
              boxSizing: "border-box",
              outline: "none",
            }}
            onInput={handleInputChange}
          />
        </div>
      </div>
    </div>
  );
}
