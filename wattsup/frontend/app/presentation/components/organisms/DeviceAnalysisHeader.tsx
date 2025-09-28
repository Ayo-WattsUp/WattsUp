interface DeviceAnalysisHeaderProps {
  hasDevices: boolean;
}

export default function DeviceAnalysisHeader({
  hasDevices,
}: DeviceAnalysisHeaderProps) {
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() - 1);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 7);
  const fmt = (d: Date) => `${d.getMonth() + 1}.${d.getDate()}`;
  const dateRange = `${fmt(startDate)} - ${fmt(endDate)}`;

  return (
    <div
      style={{
        width: "360px",
        height: "65px",
        padding: "10px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div
        style={{
          fontSize: "24px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: 600,
          color: "#333",
          textAlign: "left",
        }}
      >
        기기별 종합 분석
      </div>
      {hasDevices && (
        <div
          style={{
            fontSize: "12px",
            color: "#6b7280",
            fontFamily: "Paperlogy-3Light",
            fontWeight: 300,
          }}
        >
          기준 {dateRange}
        </div>
      )}
    </div>
  );
}
