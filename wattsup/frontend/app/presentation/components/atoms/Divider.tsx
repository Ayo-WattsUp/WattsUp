import React from "react";

interface DividerProps {
  margin?: string;
  color?: string;
  height?: string;
}

export default function Divider({
  margin = "0 20px",
  color = "#e0e0e0",
  height = "1px",
}: DividerProps) {
  return (
    <div
      style={{
        height,
        backgroundColor: color,
        margin,
      }}
    />
  );
}
