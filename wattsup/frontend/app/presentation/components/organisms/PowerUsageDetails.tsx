import { Lightbulb, Zap, Clock, DollarSign } from "lucide-react";

interface PowerUsageDetailsProps {
  peakHours: {
    start: number;
    end: number;
    usage: number;
  };
  offPeakHours: {
    start: number;
    end: number;
    usage: number;
  };
  totalCost: number;
  averageDailyUsage: number;
  unit: string;
}

export default function PowerUsageDetails({
  peakHours,
  offPeakHours,
  totalCost,
  averageDailyUsage,
  unit,
}: PowerUsageDetailsProps) {
  const formatTime = (hour: number) => {
    return `${hour}시`;
  };

  const formatTimeRange = (start: number, end: number) => {
    return `${formatTime(start)} ~ ${formatTime(end)}`;
  };

  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: "12px",
        padding: "20px",
        margin: "16px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        border: "1px solid #f0f0f0",
      }}
    >
      {/* 헤더 */}
      <h2
        style={{
          fontSize: "18px",
          fontWeight: "600",
          color: "#333",
          margin: "0 0 20px 0",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        전력 사용량 상세 정보
      </h2>

      {/* 상세 정보 그리드 */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "16px",
        }}
      >
        {/* 피크 시간대 */}
        <div
          style={{
            padding: "16px",
            backgroundColor: "#fff5f5",
            borderRadius: "8px",
            border: "1px solid #fed7d7",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <Zap size={16} color="#e53e3e" />
            <span
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "#e53e3e",
              }}
            >
              피크 시간대
            </span>
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#666",
              marginBottom: "4px",
            }}
          >
            {formatTimeRange(peakHours.start, peakHours.end)}
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: "600",
              color: "#333",
            }}
          >
            {peakHours.usage.toLocaleString()} {unit}
          </div>
        </div>

        {/* 오프피크 시간대 */}
        <div
          style={{
            padding: "16px",
            backgroundColor: "#f0fff4",
            borderRadius: "8px",
            border: "1px solid #c6f6d5",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <Lightbulb size={16} color="#38a169" />
            <span
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "#38a169",
              }}
            >
              오프피크 시간대
            </span>
          </div>
          <div
            style={{
              fontSize: "12px",
              color: "#666",
              marginBottom: "4px",
            }}
          >
            {formatTimeRange(offPeakHours.start, offPeakHours.end)}
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: "600",
              color: "#333",
            }}
          >
            {offPeakHours.usage.toLocaleString()} {unit}
          </div>
        </div>

        {/* 일평균 사용량 */}
        <div
          style={{
            padding: "16px",
            backgroundColor: "#f7fafc",
            borderRadius: "8px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <Clock size={16} color="#4a5568" />
            <span
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "#4a5568",
              }}
            >
              일평균 사용량
            </span>
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: "600",
              color: "#333",
            }}
          >
            {averageDailyUsage.toLocaleString()} {unit}
          </div>
        </div>

        {/* 총 전기요금 */}
        <div
          style={{
            padding: "16px",
            backgroundColor: "#fffaf0",
            borderRadius: "8px",
            border: "1px solid #fbd38d",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <DollarSign size={16} color="#dd6b20" />
            <span
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "#dd6b20",
              }}
            >
              총 전기요금
            </span>
          </div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: "600",
              color: "#333",
            }}
          >
            {totalCost.toLocaleString()}원
          </div>
        </div>
      </div>
    </div>
  );
}
