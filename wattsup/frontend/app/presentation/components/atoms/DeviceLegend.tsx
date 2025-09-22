interface DeviceLegendItem {
  device: string;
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
              color: "white",
            }}
          >
            {item.device}
          </span>
        </div>
      ))}
    </div>
  );
}