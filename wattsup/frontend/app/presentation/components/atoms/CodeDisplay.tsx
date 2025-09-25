import React from "react";
import { Copy } from "lucide-react";

interface CodeDisplayProps {
  code: string;
  label?: string;
  onCopy?: () => void;
}

export default function CodeDisplay({
  code,
  label = "하우스 코드",
  onCopy,
}: CodeDisplayProps) {
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    onCopy?.();
  };

  return (
    <div>
      <div
        style={{
          fontSize: "12px",
          fontFamily: "Paperlogy-4Regular, sans-serif",
          opacity: 0.8,
          marginBottom: "2px",
          color: "white",
        }}
      >
        {label}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div
          style={{
            fontSize: "18px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            backgroundColor: "rgba(255, 255, 255, 0.2)",
            padding: "5px 12px",
            borderRadius: "8px",
            letterSpacing: "1px",
            color: "white",
          }}
        >
          {code}
        </div>
        <button
          onClick={handleCopy}
          style={{
            background: "rgba(255, 255, 255, 0.2)",
            border: "none",
            borderRadius: "6px",
            padding: "6px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Copy size={16} color="white" />
        </button>
      </div>
    </div>
  );
}
