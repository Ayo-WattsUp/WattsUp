interface DeviceLegendItem {
  device: string;
  usage: number;
  color: string;
}

interface DeviceLegendProps {
  items: DeviceLegendItem[];
}

export default function DeviceLegend({ items }: DeviceLegendProps) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "280px",
      }}
    >
      {items.map((item, index) => (
        <div
          key={index}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            opacity: item.usage > 0 ? 1 : 0.5, // 기기가 없으면 반투명 처리
          }}
        >
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor: item.color,
            }}
          />
          <span
            style={{
              fontFamily: "Paperlogy-3Light, sans-serif",
              fontSize: "16px",
              color: item.usage > 0 ? "white" : "#CCCCCC", // 기기가 없으면 회색 텍스트
            }}
          >
            {item.device}
          </span>
        </div>
      ))}
    </div>
  );
}
