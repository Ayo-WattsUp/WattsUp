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
        boxShadow: "inset 0 1px 1px rgba(0, 0, 0, 0.1)",
        border: "1px solidrgb(2, 2, 3)",
      }}
    >
      {/* 왼쪽 옵션 */}
      <button
        onClick={() => onToggle("left")}
        style={{
          padding: "6px 10px",
          borderRadius: "7px",
          fontSize: "16px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: "500",
          border: "none",
          cursor: "pointer",
          transition: "all 0.3s ease",
          backgroundColor:
            activeOption === "left" ? "rgb(28, 137, 255)" : "transparent",
          color: activeOption === "left" ? "white" : "#64748b",
          boxShadow:
            activeOption === "left"
              ? "0 1px 1px rgba(59, 130, 246, 0.3)"
              : "none",
          transform: activeOption === "left" ? "translateY(-1px)" : "none",
          // 브라우저 기본 효과 제거
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          WebkitUserSelect: "none",
          MozUserSelect: "none",
          msUserSelect: "none",
          userSelect: "none",
          WebkitAppearance: "none",
          MozAppearance: "none",
          appearance: "none",
        }}
        onFocus={(e) => (e.target.style.outline = "none")}
        onMouseDown={(e) => e.preventDefault()}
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
      {/* <div
        style={{
          width: "1px",
          height: "24px",
          backgroundColor: "#cbd5e1",
          margin: "auto 2px",
          opacity: 0.5,
        }}
      /> */}

      {/* 오른쪽 옵션 */}
      <button
        onClick={() => onToggle("right")}
        style={{
          padding: "6px 10px",
          borderRadius: "7px",
          fontSize: "16px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: "500",
          border: "none",
          cursor: "pointer",
          transition: "all 0.3s ease",
          backgroundColor:
            activeOption === "right" ? "rgb(28, 137, 255)" : "transparent",
          color: activeOption === "right" ? "white" : "#64748b",
          boxShadow:
            activeOption === "right"
              ? "0 1px 1px rgba(59, 130, 246, 0.3)"
              : "none",
          transform: activeOption === "right" ? "translateY(-1px)" : "none",
          // 브라우저 기본 효과 제거
          outline: "none",
          WebkitTapHighlightColor: "transparent",
          WebkitUserSelect: "none",
          MozUserSelect: "none",
          msUserSelect: "none",
          userSelect: "none",
          WebkitAppearance: "none",
          MozAppearance: "none",
          appearance: "none",
        }}
        onFocus={(e) => (e.target.style.outline = "none")}
        onMouseDown={(e) => e.preventDefault()}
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
