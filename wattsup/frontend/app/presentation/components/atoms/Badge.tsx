import React from "react";

interface BadgeProps {
  title: string;
  description: string;
  icon: string;
  color: "gold" | "silver" | "bronze" | "green" | "blue" | "purple";
  className?: string;
}

const colorStyles = {
  gold: {
    background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)",
    border: "2px solid #FFD700",
    textColor: "#B8860B",
  },
  silver: {
    background: "linear-gradient(135deg, #C0C0C0 0%, #A8A8A8 100%)",
    border: "2px solid #C0C0C0",
    textColor: "#696969",
  },
  bronze: {
    background: "linear-gradient(135deg, #CD7F32 0%, #B87333 100%)",
    border: "2px solid #CD7F32",
    textColor: "#8B4513",
  },
  green: {
    background: "linear-gradient(135deg, #4CAF50 0%, #45a049 100%)",
    border: "2px solid #4CAF50",
    textColor: "#2E7D32",
  },
  blue: {
    background: "linear-gradient(135deg, #2196F3 0%, #1976D2 100%)",
    border: "2px solid #2196F3",
    textColor: "#1565C0",
  },
  purple: {
    background: "linear-gradient(135deg, #9C27B0 0%, #7B1FA2 100%)",
    border: "2px solid #9C27B0",
    textColor: "#6A1B9A",
  },
};

export default function Badge({
  title,
  description,
  icon,
  color,
  className = "",
}: BadgeProps) {
  const style = colorStyles[color];

  return (
    <div
      className={`rounded-xl p-4 ${className}`}
      style={{
        background: style.background,
        border: style.border,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* 배경 패턴 */}
      <div
        style={{
          position: "absolute",
          top: -10,
          right: -10,
          fontSize: "60px",
          opacity: 0.1,
          transform: "rotate(15deg)",
        }}
      >
        {icon}
      </div>

      {/* 컨텐츠 */}
      <div style={{ position: "relative", zIndex: 1 }}>
        <div
          style={{
            fontSize: "24px",
            marginBottom: "4px",
          }}
        >
          {icon}
        </div>
        <h3
          style={{
            fontSize: "18px",
            fontWeight: "700",
            color: "white",
            margin: 0,
            marginBottom: "4px",
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.3)",
          }}
        >
          {title}
        </h3>
        <p
          style={{
            fontSize: "14px",
            color: "rgba(255, 255, 255, 0.9)",
            margin: 0,
            lineHeight: 1.4,
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.2)",
          }}
        >
          {description}
        </p>
      </div>
    </div>
  );
}
