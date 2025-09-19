import { type ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface SettingItemProps {
  icon: ReactNode;
  text: string;
  onClick?: () => void;
  isExpanded?: boolean;
}

export default function SettingItem({ icon, text, onClick, isExpanded = false }: SettingItemProps) {
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        height: "45px",
        cursor: onClick ? "pointer" : "default",
      }}
    >
      {/* 좌측 아이콘 영역 */}
      <div
        style={{
          width: "45px",
          height: "45px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </div>

      {/* 중앙 텍스트 */}
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            fontSize: "20px",
            color: "black",
          }}
        >
          {text}
        </span>
      </div>

      {/* 우측 하단 화살표 */}
      <div
        style={{
          width: "45px",
          height: "45px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isExpanded ? (
          <ChevronUp size={24} color="black" />
        ) : (
          <ChevronDown size={24} color="black" />
        )}
      </div>
    </div>
  );
}