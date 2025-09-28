import React from "react";
import { PiggyBank } from "lucide-react";
import CardTitle from "../atoms/CardTitle";
import CountingNumber from "../atoms/CountingNumber";

interface MonthlyBillCardProps {
  currentMonth: string;
  monthlyCost: number;
  forecastExtraCost: number;
  realTimePrice: number;
  billingData: {
    monthlyExpectedBill: number;
    previousMonthBill: number;
    currency: string;
    savings: any;
    comparisonImage: string;
  };
  savingsMessage: string;
  sseConnectionStatus: "disconnected" | "connecting" | "connected";
  currentSlide: number;
}

const MonthlyBillCard: React.FC<MonthlyBillCardProps> = ({
  currentMonth,
  monthlyCost,
  forecastExtraCost,
  realTimePrice,
  billingData,
  savingsMessage,
  sseConnectionStatus,
  currentSlide,
}) => {
  // 절약 메시지에서 화살표와 색상을 결정하는 함수
  const getSavingsDisplay = (message: string) => {
    const isSaving = message.includes("절약");
    const isIncrease = message.includes("증가") || message.includes("낭비");

    if (isSaving) {
      return {
        text: message,
        arrow: "▼",
        color: "#10b981", // 민트색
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
          paddingTop: "10px",
        }}
      >
        <div style={{ position: "relative" }}>
          <CardTitle
            icon={<PiggyBank size={22} color="white" />}
            title={currentMonth}
          />
        </div>
      </div>

      {/* 중앙 영역 - 실시간 상태와 금액 표시 */}
      <div
        style={{
          height: "120px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: "8px",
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
                sseConnectionStatus === "connected"
                  ? "#10b981"
                  : sseConnectionStatus === "connecting"
                    ? "#f59e0b"
                    : "#ef4444",
              animation:
                sseConnectionStatus === "connected" && realTimePrice > 0
                  ? "pulse 2s infinite"
                  : "none",
            }}
            title={
              sseConnectionStatus === "connected"
                ? "실시간 연결됨"
                : sseConnectionStatus === "connecting"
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
              monthlyCost > 0
                ? monthlyCost + forecastExtraCost
                : realTimePrice > 0
                  ? realTimePrice
                  : billingData.monthlyExpectedBill
            }
            duration={800}
            formatNumber={(num) => Math.round(num).toLocaleString()}
            style={{
              fontFamily: "Paperlogy-7Bold, sans-serif",
              fontSize: "52px",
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
            {billingData.currency}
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
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
          }}
        >
          <span
            style={{
              fontFamily: "Paperlogy-6SemiBold, sans-serif",
              fontSize: "20px",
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

      {/* 캐러셀 인디케이터 영역 */}
      <div
        style={{
          height: "40px",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: "2px",
          paddingTop: "10px",
          paddingBottom: "10px",
        }}
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <button
            key={index}
            style={{
              width: "20px",
              height: "4px",
              border: "none",
              backgroundColor: index === currentSlide ? "#ffffff" : "#d1d5db",
              cursor: "pointer",
              transition: "background-color 0.2s ease",
            }}
          />
        ))}
      </div>
    </>
  );
};

export default MonthlyBillCard;
