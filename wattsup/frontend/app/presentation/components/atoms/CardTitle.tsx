import { type ReactNode } from "react";

interface CardTitleProps {
  icon: ReactNode;
  title: string;
}

export default function CardTitle({ icon, title }: CardTitleProps) {
  return (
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
          color: "white",
          lineHeight: "1",
        }}
      >
        {title}
      </span>
    </div>
  );
}