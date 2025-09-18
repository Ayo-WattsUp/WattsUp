import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import Badge from "../atoms/Badge";
import { useUserTitle } from "../../../features/analytics/application/hooks/useUserTitle";

interface PowerUsageSummaryProps {
  currentUsage: number;
  previousUsage: number;
  unit: string;
  period: string;
}

export default function PowerUsageSummary({
  currentUsage,
  previousUsage,
  unit,
  period,
}: PowerUsageSummaryProps) {
  const difference = currentUsage - previousUsage;
  const percentageChange =
    previousUsage > 0 ? (difference / previousUsage) * 100 : 0;
  const isIncrease = difference > 0;
  const isDecrease = difference < 0;

  // 사용자 칭호 훅 사용
  const { userTitle, loading: titleLoading } = useUserTitle();

  const getTrendIcon = () => {
    if (isIncrease) return <TrendingUp size={16} color="#f44336" />;
    if (isDecrease) return <TrendingDown size={16} color="#4caf50" />;
    return <Minus size={16} color="#9e9e9e" />;
  };

  const getTrendColor = () => {
    if (isIncrease) return "#f44336";
    if (isDecrease) return "#4caf50";
    return "#9e9e9e";
  };

  return (
    <div style={{ margin: "16px" }}>
      {/* 사용자 칭호 카드 */}
      {!titleLoading && userTitle && (
        <div style={{ marginBottom: "16px" }}>
          <Badge
            title={userTitle.title}
            description={userTitle.description}
            icon={userTitle.icon}
            color={userTitle.color as any}
          />
        </div>
      )}

      {/* 기존 전력 사용량 카드 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
          border: "1px solid #f0f0f0",
        }}
      >
        {/* 헤더 */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
          }}
        >
          <h2
            style={{
              fontSize: "18px",
              fontWeight: "600",
              color: "#333",
              margin: 0,
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
          >
            {period} 전력 사용량
          </h2>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "14px",
              color: getTrendColor(),
              fontWeight: "500",
            }}
          >
            {getTrendIcon()}
            <span>
              {isIncrease ? "+" : ""}
              {Math.abs(percentageChange).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* 사용량 표시 */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "8px",
            marginBottom: "8px",
          }}
        >
          <span
            style={{
              fontSize: "32px",
              fontWeight: "700",
              color: "#333",
              fontFamily:
                "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            }}
          >
            {currentUsage.toLocaleString()}
          </span>
          <span
            style={{
              fontSize: "16px",
              color: "#666",
              fontWeight: "500",
            }}
          >
            {unit}
          </span>
        </div>

        {/* 이전 사용량 비교 */}
        <div
          style={{
            fontSize: "14px",
            color: "#666",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <span>이전 {period}:</span>
          <span style={{ fontWeight: "500" }}>
            {previousUsage.toLocaleString()} {unit}
          </span>
          <span style={{ color: getTrendColor(), fontWeight: "500" }}>
            ({isIncrease ? "+" : ""}
            {difference.toLocaleString()} {unit})
          </span>
        </div>
      </div>
    </div>
  );
}
