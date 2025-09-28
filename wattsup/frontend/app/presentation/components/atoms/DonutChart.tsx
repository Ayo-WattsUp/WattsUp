interface DeviceUsageData {
  device: string;
  usage: number;
  color: string;
}

interface DonutChartProps {
  data: DeviceUsageData[];
  size?: number;
  centerText?: string;
  centerUnit?: string;
}

export default function DonutChart({
  data,
  size = 185,
  centerText,
  centerUnit,
}: DonutChartProps) {
  const total = data.reduce((sum, item) => sum + item.usage, 0);
  const centerX = size / 2;
  const centerY = size / 2.1;
  const radius = size * 0.38;
  const strokeWidth = size * 0.14;

  let currentAngle = 0;

  const createPath = (startAngle: number, endAngle: number) => {
    const startAngleRad = (startAngle - 90) * (Math.PI / 180);
    const endAngleRad = (endAngle - 90) * (Math.PI / 180);

    const x1 = centerX + radius * Math.cos(startAngleRad);
    const y1 = centerY + radius * Math.sin(startAngleRad);
    const x2 = centerX + radius * Math.cos(endAngleRad);
    const y2 = centerY + radius * Math.sin(endAngleRad);

    // 360도 전체인 경우 두 개의 arc로 나누어 그리기
    if (endAngle - startAngle >= 360) {
      const midAngleRad = (startAngle + 180 - 90) * (Math.PI / 180);
      const midX = centerX + radius * Math.cos(midAngleRad);
      const midY = centerY + radius * Math.sin(midAngleRad);

      return `M ${x1} ${y1} A ${radius} ${radius} 0 1 1 ${midX} ${midY} A ${radius} ${radius} 0 1 1 ${x1} ${y1}`;
    }

    const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
  };

  return (
    <svg width={size} height={size}>
      {data.map((item, index) => {
        if (item.usage === 0) return null;

        const percentage = (item.usage / total) * 100;
        const angle = (percentage / 100) * 360;
        const startAngle = currentAngle;
        const endAngle = currentAngle + angle;

        const path = createPath(startAngle, endAngle);
        currentAngle += angle;

        return (
          <path
            key={index}
            d={path}
            stroke={item.color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="butt"
          />
        );
      })}
      {centerText && (
        <text
          x={centerX + 1}
          y={centerY - 6}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontFamily: "Paperlogy-7Bold, sans-serif",
            fontSize: "46px",
            fill: "white",
            letterSpacing: "2px",
          }}
        >
          {centerText}
        </text>
      )}
      {centerUnit && (
        <text
          x={centerX}
          y={centerY + 26}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            fontSize: "18px",
            fill: "white",
          }}
        >
          {centerUnit}
        </text>
      )}
    </svg>
  );
}
