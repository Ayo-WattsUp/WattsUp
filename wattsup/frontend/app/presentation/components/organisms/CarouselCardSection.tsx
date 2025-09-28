import CardTitle from "../atoms/CardTitle";
import CountingNumber from "../atoms/CountingNumber";

interface Props {
  icon: React.ReactNode;
  title: string;
  sseStatus: "disconnected" | "connecting" | "connected";
  realTimePrice: number;
  monthlyCost: number;
  forecastExtraCost: number;
}

export default function CarouselCardSection({
  icon,
  title,
  sseStatus,
  realTimePrice,
  monthlyCost,
  forecastExtraCost,
}: Props) {
  return (
    <>
      {/* 상단 제목 영역 */}
      <div
        style={{
          height: "60px",
          display: "flex",
          alignItems: "center",
          paddingTop: "10px",
          position: "relative",
        }}
      >
        <CardTitle icon={icon} title={title} />
        <div
          style={{
            position: "absolute",
            top: "10px",
            right: "20px",
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            backgroundColor:
              sseStatus === "connected"
                ? "#10b981"
                : sseStatus === "connecting"
                  ? "#f59e0b"
                  : "#ef4444",
            animation:
              sseStatus === "connected" && realTimePrice > 0
                ? "pulse 2s infinite"
                : "none",
          }}
          title={
            sseStatus === "connected"
              ? "실시간 연결됨"
              : sseStatus === "connecting"
                ? "연결 중..."
                : "연결 끊어짐"
          }
        />
      </div>

      {/* 중앙 금액 영역 */}
      <div
        style={{
          height: "190px",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center",
          paddingTop: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "6px",
          }}
        >
          <CountingNumber
            value={
              monthlyCost > 0 ? monthlyCost + forecastExtraCost : realTimePrice
            }
            duration={800}
            formatNumber={(num) => Math.round(num).toString()}
            style={{
              fontFamily: "Paperlogy-7Bold, sans-serif",
              fontSize: "56px",
              color: "white",
              lineHeight: "1",
            }}
          />
          <span
            style={{
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontSize: "28px",
              color: "white",
              lineHeight: "1",
            }}
          >
            원
          </span>
        </div>
      </div>
    </>
  );
}
