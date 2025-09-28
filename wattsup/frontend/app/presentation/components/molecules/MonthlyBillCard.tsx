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
}

const MonthlyBillCard: React.FC<MonthlyBillCardProps> = ({
  currentMonth,
  monthlyCost,
  forecastExtraCost,
  realTimePrice,
  billingData,
  savingsMessage,
  sseConnectionStatus,
}) => {
  return (
    <>
      {/* 상단 영역 */}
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
          <CardTitle
            icon={<PiggyBank size={22} color="white" />}
            title={currentMonth}
          />
          {/* SSE 연결 상태 인디케이터 */}
          <div
            style={{
              position: "absolute",
              top: "0",
              right: "20px",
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
                  : realTimePrice > 0
                    ? realTimePrice
                    : billingData.monthlyExpectedBill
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
              {billingData.currency}
            </span>
          </div>
        </div>
      </div>

      {/* 하단 영역 */}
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
          src={billingData.comparisonImage}
          alt="절약 비교 이미지"
          style={{
            width: "100%",
            height: "100%",
            objectFit: "contain",
          }}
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
};

export default MonthlyBillCard;
