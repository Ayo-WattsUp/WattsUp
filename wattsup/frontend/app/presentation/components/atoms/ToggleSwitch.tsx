interface ToggleSwitchProps {
  leftLabel: string;
  rightLabel: string;
  activeOption: "left" | "right";
  onToggle: (option: "left" | "right") => void;
  className?: string;
}

export default function ToggleSwitch({
  leftLabel,
  rightLabel,
  activeOption,
  onToggle,
  className = "",
}: ToggleSwitchProps) {
  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        backgroundColor: "#f1f5f9",
        borderRadius: "12px",
        padding: "3px",
        position: "relative",
        boxShadow: "inset 0 2px 4px rgba(0, 0, 0, 0.1)",
        border: "1px solid #e2e8f0",
      }}
    >
      {/* 왼쪽 옵션 */}
      <button
        onClick={() => onToggle("left")}
        style={{
          padding: "6px 10px",
          borderRadius: "8px",
          fontSize: "16px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: "600",
          border: "none",
          cursor: "pointer",
          transition: "all 0.2s ease",
          backgroundColor: activeOption === "left" ? "#6366f1" : "transparent",
          color: activeOption === "left" ? "white" : "#64748b",
          boxShadow:
            activeOption === "left"
              ? "0 2px 4px rgba(99, 102, 241, 0.3)"
              : "none",
          transform: activeOption === "left" ? "translateY(-1px)" : "none",
        }}
        onMouseEnter={(e) => {
          if (activeOption !== "left") {
            e.currentTarget.style.backgroundColor = "#f8fafc";
            e.currentTarget.style.color = "#475569";
          }
        }}
        onMouseLeave={(e) => {
          if (activeOption !== "left") {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#64748b";
          }
        }}
      >
        {leftLabel}
      </button>

      {/* 구분선 */}
      <div
        style={{
          width: "1px",
          height: "24px",
          backgroundColor: "#cbd5e1",
          margin: "auto 2px",
          opacity: 0.5,
        }}
      />

      {/* 오른쪽 옵션 */}
      <button
        onClick={() => onToggle("right")}
        style={{
          padding: "6px 10px",
          borderRadius: "8px",
          fontSize: "16px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: "600",
          border: "none",
          cursor: "pointer",
          transition: "all 0.2s ease",
          backgroundColor: activeOption === "right" ? "#6366f1" : "transparent",
          color: activeOption === "right" ? "white" : "#64748b",
          boxShadow:
            activeOption === "right"
              ? "0 2px 4px rgba(99, 102, 241, 0.3)"
              : "none",
          transform: activeOption === "right" ? "translateY(-1px)" : "none",
        }}
        onMouseEnter={(e) => {
          if (activeOption !== "right") {
            e.currentTarget.style.backgroundColor = "#f8fafc";
            e.currentTarget.style.color = "#475569";
          }
        }}
        onMouseLeave={(e) => {
          if (activeOption !== "right") {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "#64748b";
          }
        }}
      >
        {rightLabel}
      </button>
    </div>
  );
}
