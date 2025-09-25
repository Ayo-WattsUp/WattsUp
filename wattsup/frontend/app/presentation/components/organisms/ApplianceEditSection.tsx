import React, { useState } from "react";
import { Zap } from "lucide-react";
import ApplianceEditCard from "../molecules/ApplianceEditCard";
import SettingItem from "../molecules/SettingItem";

interface ApplianceEditSectionProps {
  appliances: Array<{
    id: string;
    name: string;
    category: string;
    releaseYear?: number | null;
  }>;
  onYearUpdate: (id: string, year: number | null) => void;
}

export default function ApplianceEditSection({
  appliances,
  onYearUpdate,
}: ApplianceEditSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingStates, setEditingStates] = useState<{
    [key: string]: boolean;
  }>({});

  const handleToggle = () => {
    setIsExpanded(!isExpanded);
  };

  const handleYearChange = (id: string, year: number | null) => {
    // 로컬 상태 업데이트 (실제로는 서버에 저장)
    console.log(`기기 ${id}의 연도를 ${year}로 변경`);
  };

  const handleSave = (id: string, year: number | null) => {
    onYearUpdate(id, year);
    setEditingStates((prev) => ({ ...prev, [id]: false }));
  };

  const handleCancel = (id: string) => {
    setEditingStates((prev) => ({ ...prev, [id]: false }));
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
        text="내 기기 수정"
        onClick={handleToggle}
        isExpanded={isExpanded}
      />

      {isExpanded && (
        <div style={{ marginTop: "20px", color: "black" }}>
          {/* 기기 목록 */}
          {appliances.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "40px 20px",
                color: "#666",
                fontSize: "16px",
              }}
            >
              등록된 기기가 없습니다.
            </div>
          ) : (
            appliances.map((appliance) => (
              <ApplianceEditCard
                key={appliance.id}
                id={appliance.id}
                name={appliance.name}
                category={appliance.category}
                releaseYear={appliance.releaseYear}
                onYearChange={handleYearChange}
                onSave={handleSave}
                onCancel={handleCancel}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
