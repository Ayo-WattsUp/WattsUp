import React, { useState } from "react";
import {
  Refrigerator,
  Wind,
  WashingMachine,
  Tv,
  Monitor,
  Smartphone,
  Home,
  Settings,
} from "lucide-react";

interface ApplianceEditCardProps {
  id: string;
  name: string;
  category: string;
  releaseYear?: number | null;
  onYearChange: (id: string, year: number | null) => void;
  onSave: (id: string, year: number | null) => void;
  onCancel: (id: string) => void;
}

// 카테고리별 아이콘 매핑
const getCategoryIcon = (category: string) => {
  const iconProps = { size: 32, color: "#4A89FF" };

  switch (category.toLowerCase()) {
    case "refrigerator":
    case "냉장고":
      return <Refrigerator {...iconProps} />;
    case "air_conditioner":
    case "에어컨":
      return <Wind {...iconProps} />;
    case "washing_machine":
    case "세탁기":
      return <WashingMachine {...iconProps} />;
    case "tv":
    case "티비":
      return <Tv {...iconProps} />;
    case "monitor":
    case "모니터":
      return <Monitor {...iconProps} />;
    case "smartphone":
    case "스마트폰":
      return <Smartphone {...iconProps} />;
    default:
      return <Home {...iconProps} />;
  }
};

export default function ApplianceEditCard({
  id,
  name,
  category,
  releaseYear,
  onYearChange,
  onSave,
  onCancel,
}: ApplianceEditCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editYear, setEditYear] = useState<number | null>(releaseYear || null);

  const handleYearInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    // 4자리 숫자만 허용
    if (value.length > 4) {
      e.target.value = value.slice(0, 4);
    }
    // 숫자가 아닌 문자 제거
    e.target.value = value.replace(/[^0-9]/g, "");

    const year = value ? parseInt(value) : null;
    setEditYear(year);
  };

  const handleSave = () => {
    onYearChange(id, editYear);
    onSave(id, editYear);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditYear(releaseYear || null);
    setIsEditing(false);
    onCancel(id);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  return (
    <div
      style={{
        backgroundColor: "#F9FAFB",
        borderRadius: "20px",
        padding: "15px",
        marginBottom: "15px",
        border: isEditing ? "2px solid #4A89FF" : "1px solid #E9ECEF",
        transition: "all 0.2s ease",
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
          {getCategoryIcon(category)}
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
            {name}
          </div>

          {/* 년도 입력/표시 */}
          {isEditing ? (
            <input
              type="number"
              placeholder="입력해주세요"
              min="1970"
              max="2025"
              maxLength={4}
              value={editYear || ""}
              style={{
                width: "100%",
                height: "40px",
                backgroundColor: "#F8F9FA",
                border: "2px solid #4A89FF",
                borderRadius: "12px",
                padding: "0 12px",
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: "#333",
                boxSizing: "border-box",
                outline: "none",
              }}
              onChange={handleYearInputChange}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "40px",
                backgroundColor: "#F8F9FA",
                border: "2px solid #E9ECEF",
                borderRadius: "12px",
                padding: "0 12px",
                fontSize: "16px",
                fontFamily: "Paperlogy-4Regular, sans-serif",
                color: releaseYear ? "#333" : "#999",
                display: "flex",
                alignItems: "center",
                cursor: "pointer",
              }}
              onClick={handleEdit}
            >
              {releaseYear ? `${releaseYear}년` : "입력해주세요"}
            </div>
          )}
        </div>

        {/* 편집 버튼 */}
        {!isEditing && (
          <button
            onClick={handleEdit}
            style={{
              width: "40px",
              height: "40px",
              backgroundColor: "#4A89FF",
              border: "none",
              borderRadius: "10px",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              marginTop: "8px",
              transition: "all 0.2s ease",
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = "scale(0.95)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <Settings size={20} />
          </button>
        )}
      </div>

      {/* 편집 모드일 때 저장/취소 버튼 */}
      {isEditing && (
        <div
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "center",
            marginTop: "20px",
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
  );
}
