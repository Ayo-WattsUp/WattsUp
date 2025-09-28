import HamsterWheel from "../../components/molecules/HamsterWheel";

interface HamsterWheelCardProps {
  averageHours: number;
}

export default function HamsterWheelCard({
  averageHours,
}: HamsterWheelCardProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
        overflow: "hidden",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <div
        style={{
          borderRadius: "8px",
          overflow: "hidden",
          width: "100%",
          height: "100%",
        }}
      >
        <HamsterWheel averageHours={averageHours} />
      </div>
    </div>
  );
}
