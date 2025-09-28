import { ToggleSwitch } from "../../components/atoms";

interface ToggleSwitchHeaderProps {
  viewMode: "left" | "right";
  setViewMode: (mode: "left" | "right") => void;
}

export default function ToggleSwitchHeader({
  viewMode,
  setViewMode,
}: ToggleSwitchHeaderProps) {
  return (
    <div
      style={{
        width: "360px",
        height: "60px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
      }}
    >
      <ToggleSwitch
        leftLabel="기간별"
        rightLabel="기기별"
        activeOption={viewMode}
        onToggle={setViewMode}
      />
    </div>
  );
}
