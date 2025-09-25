import React from "react";

interface DateDisplayProps {
  date: string | Date;
  label?: string;
  format?: "ko-KR" | "en-US";
}

export default function DateDisplay({
  date,
  label = "가입일",
  format = "ko-KR",
}: DateDisplayProps) {
  const formatDate = (dateValue: string | Date) => {
    if (!dateValue) return "2025.08.01";

    const dateObj =
      typeof dateValue === "string" ? new Date(dateValue) : dateValue;
    return dateObj.toLocaleDateString(format);
  };

  return (
    <div style={{ textAlign: "right" }}>
      <div
        style={{
          fontSize: "12px",
          fontFamily: "Paperlogy-4Regular, sans-serif",
          opacity: 0.8,
          color: "white",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: "14px",
          fontFamily: "Paperlogy-5Medium, sans-serif",
          color: "white",
        }}
      >
        {formatDate(date)}
      </div>
    </div>
  );
}
