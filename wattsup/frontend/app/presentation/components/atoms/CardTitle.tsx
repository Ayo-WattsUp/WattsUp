import { type ReactNode } from "react";

interface CardTitleProps {
  icon: ReactNode;
  title: string;
  rightText?: string;
  textColor?: string;
}

export default function CardTitle({ icon, title, rightText, textColor = "white" }: CardTitleProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        {/* 아이콘 영역 - 22x22 */}
        <div
          style={{
            width: "22px",
            height: "22px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </div>

        {/* 타이틀 */}
        <span
          style={{
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            fontSize: "24px",
            color: textColor,
            lineHeight: "1",
          }}
        >
          {title}
        </span>
      </div>

      {/* 오른쪽 텍스트 */}
      {rightText && (
        <span
          style={{
            fontFamily: "Paperlogy-3Light, sans-serif",
            fontSize: "12px",
            color: "#888888",
            lineHeight: "1",
          }}
        >
          {rightText}
        </span>
      )}
    </div>
  );
}