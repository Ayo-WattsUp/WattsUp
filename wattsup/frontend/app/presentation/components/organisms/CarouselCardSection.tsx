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
  currentSlide: number;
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
  currentSlide,
}: Props) {
  // 절약 메시지에서 화살표와 색상을 결정하는 함수
  const getSavingsDisplay = (message: string) => {
    const isSaving = message.includes("절약");
    const isIncrease = message.includes("증가") || message.includes("낭비");

    if (isSaving) {
      return {
        text: message,
        arrow: "▼",
        color: "rgb(110, 160, 254)", // 하늘색
      };
    } else if (isIncrease) {
      return {
        text: message.replace("낭비", "증가"),
        arrow: "▲",
        color: "#ef4444", // 빨간색
      };
    }

    return {
      text: message,
      arrow: "",
      color: "white",
    };
  };

  const savingsDisplay = getSavingsDisplay(savingsMessage);

  return (
    <>
      {/* 상단 영역 - 제목만 표시 */}
      <div
        style={{
          height: "50px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          paddingTop: "12px",
          paddingLeft: "12px",
          paddingRight: "10px",
        }}
      >
        <div style={{ position: "relative" }}>
          <CardTitle icon={icon} title={title} />
        </div>
      </div>

      {/* 중앙 영역 - 실시간 상태와 금액 표시 */}
      <div
        style={{
          height: "120px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "8px",
          paddingBottom: "10px",
        }}
      >
        {/* 실시간 요금 상태 표시 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <span
            style={{
              fontFamily: "Paperlogy-4Regular, sans-serif",
              fontSize: "16px",
              color: "#9ca3af",
            }}
          >
            실시간 요금
          </span>
          <div
            style={{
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

        {/* 금액 표시 */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "4px",
          }}
        >
          <CountingNumber
            value={
              monthlyCost > 0 ? monthlyCost + forecastExtraCost : realTimePrice
            }
            duration={800}
            formatNumber={(num) => Math.round(num).toLocaleString()}
            style={{
              fontFamily: "Paperlogy-7Bold, sans-serif",
              fontSize: "58px",
              color: "white",
              lineHeight: "1",
              marginTop: "10px",
            }}
          />
          <span
            style={{
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontSize: "32px",
              color: "white",
              lineHeight: "1",
            }}
          >
            원
          </span>
        </div>
      </div>

      {/* 하단 영역 - 절약 메시지 */}
      <div
        style={{
          height: "50px",
          padding: "5px",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingTop: "5px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            width: "100%",
          }}
        >
          <span
            style={{
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontSize: "18px",
              color: savingsDisplay.color,
              textAlign: "center",
              zIndex: 10,
            }}
          >
            {savingsDisplay.text}
          </span>
          {savingsDisplay.arrow && (
            <span
              style={{
                fontFamily: "Paperlogy-5Medium, sans-serif",
                fontSize: "18px",
                color: savingsDisplay.color,
                zIndex: 10,
              }}
            >
              {savingsDisplay.arrow}
            </span>
          )}
        </div>
      </div>
    </>
  );
}
