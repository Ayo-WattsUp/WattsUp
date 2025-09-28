import CardTitle from "../atoms/CardTitle";
import CountingNumber from "../atoms/CountingNumber";

interface Props {
  icon: React.ReactNode;
  title: string;
  sseStatus: "disconnected" | "connecting" | "connected";
  realTimePrice: number;
  monthlyCost: number;
  forecastExtraCost: number;
  comparisonImage: string;
  savingsMessage: string;
}

export default function CarouselCardSection({
  icon,
  title,
  sseStatus,
  realTimePrice,
  monthlyCost,
  forecastExtraCost,
  comparisonImage,
  savingsMessage,
}: Props) {
  return (
    <>
      <div
        style={{
          height: "95px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          paddingTop: "10px",
        }}
      >
        <div style={{ position: "relative" }}>
          <CardTitle icon={icon} title={title} />
          <div
            style={{
              position: "absolute",
              top: "0",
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

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-end",
            paddingTop: "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: "4px",
            }}
          >
            <CountingNumber
              value={
                monthlyCost > 0
                  ? monthlyCost + forecastExtraCost
                  : realTimePrice
              }
              duration={800}
              formatNumber={(num) => Math.round(num).toString()}
              style={{
                fontFamily: "Paperlogy-7Bold, sans-serif",
                fontSize: "48px",
                color: "white",
                lineHeight: "1",
              }}
            />
            <span
              style={{
                fontFamily: "Paperlogy-5Medium, sans-serif",
                fontSize: "24px",
                color: "white",
                lineHeight: "1",
              }}
            >
              원
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          height: "155px",
          padding: "10px",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <img
          src={comparisonImage}
          alt="절약 비교 이미지"
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
        <span
          style={{
            position: "absolute",
            top: "10px",
            left: "50%",
            transform: "translateX(-50%)",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            fontSize: "16px",
            color: "white",
            textAlign: "center",
            zIndex: 10,
          }}
        >
          {savingsMessage}
        </span>
      </div>
    </>
  );
}
