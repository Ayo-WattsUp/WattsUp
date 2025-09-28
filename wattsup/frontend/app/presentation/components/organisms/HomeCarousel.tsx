import React from "react";
import { PiggyBank, TrendingUpDown, HousePlug } from "lucide-react";
import HomeCard from "../molecules/HomeCard";
import CardTitle from "../atoms/CardTitle";
import CountingNumber from "../atoms/CountingNumber";
import DailyComparisonChart from "../atoms/DailyComparisonChart";
import DeviceUsageChart from "../molecules/DeviceUsageChart";

interface HomeCarouselProps {
  currentSlide: number;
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
  currentCostInt: number;
  previousCostDisplay: number;
  applianceUsage: any;
  userDevices: any[];
  getDateRange: () => string;
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
}

const HomeCarousel: React.FC<HomeCarouselProps> = ({
  currentSlide,
  monthlyCost,
  forecastExtraCost,
  realTimePrice,
  billingData,
  savingsMessage,
  sseConnectionStatus,
  currentCostInt,
  previousCostDisplay,
  applianceUsage,
  userDevices,
  getDateRange,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
}) => {
  const cardData = [
    {
      id: 1,
      icon: <PiggyBank size={22} color="white" />,
      title: "이번달 예상 요금",
      content: "첫 번째 카드 내용",
    },
    {
      id: 2,
      icon: <TrendingUpDown size={22} color="white" />,
      title: "이전달 비교",
      content: "두 번째 카드 내용",
    },
    {
      id: 3,
      icon: <HousePlug size={22} color="white" />,
      title: "기기 별 사용량",
      content: "세 번째 카드 내용",
    },
  ];

  // 현재 월 계산
  const currentMonth = React.useMemo(() => {
    const today = new Date();
    const month = today.getMonth() + 1;
    return `${month}월 예상 요금`;
  }, []);

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      style={{ cursor: "grab" }}
    >
      <HomeCard>
        {currentSlide === 0 ? (
          <MonthlyBillCard
            currentMonth={currentMonth}
            monthlyCost={monthlyCost}
            forecastExtraCost={forecastExtraCost}
            realTimePrice={realTimePrice}
            billingData={billingData}
            savingsMessage={savingsMessage}
            sseConnectionStatus={sseConnectionStatus}
          />
        ) : (
          <CarouselOtherCards
            currentSlide={currentSlide}
            cardData={cardData}
            getDateRange={getDateRange}
            currentCostInt={currentCostInt}
            previousCostDisplay={previousCostDisplay}
            applianceUsage={applianceUsage}
            userDevices={userDevices}
          />
        )}
      </HomeCard>
    </div>
  );
};

// 첫 번째 카드 컴포넌트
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

// 두 번째, 세 번째 카드 컴포넌트
interface CarouselOtherCardsProps {
  currentSlide: number;
  cardData: any[];
  getDateRange: () => string;
  currentCostInt: number;
  previousCostDisplay: number;
  applianceUsage: any;
  userDevices: any[];
}

const CarouselOtherCards: React.FC<CarouselOtherCardsProps> = ({
  currentSlide,
  cardData,
  getDateRange,
  currentCostInt,
  previousCostDisplay,
  applianceUsage,
  userDevices,
}) => {
  return (
    <div
      style={{
        height: "250px",
        padding: "10px 0",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ paddingLeft: "0", paddingRight: "0" }}>
        <CardTitle
          icon={cardData[currentSlide].icon}
          title={cardData[currentSlide].title}
          rightText={currentSlide === 1 ? getDateRange() : undefined}
        />
      </div>

      {currentSlide === 1 ? (
        <div style={{ flex: 1, marginTop: "10px" }}>
          <DailyComparisonChart
            currentMonth={[currentCostInt]}
            previousMonth={[previousCostDisplay]}
          />
        </div>
      ) : (
        <DeviceUsageChart
          applianceUsage={applianceUsage}
          userDevices={userDevices}
        />
      )}
    </div>
  );
};

export default HomeCarousel;
