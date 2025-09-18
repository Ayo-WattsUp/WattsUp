import React from "react";

interface TitleTextProps {
  text: string;
  className?: string;
}

export default function TitleText({ text, className = "" }: TitleTextProps) {
  return (
    <h2
      className={className}
      style={{
        fontSize: "24px",
        fontWeight: "700",
        color: "#333",
        margin: "24px 16px 16px 16px",
        textAlign: "left",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {text}
    </h2>
  );
}
