import React from "react";
import { PiggyBank, TrendingUpDown, HousePlug } from "lucide-react";
import HomeCard from "../molecules/HomeCard";
import CardTitle from "../atoms/CardTitle";
import CountingNumber from "../atoms/CountingNumber";
import DailyComparisonChart from "../atoms/DailyComparisonChart";
import DeviceUsageChart from "../molecules/DeviceUsageChart";
import MonthlyBillCard from "../molecules/MonthlyBillCard";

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
  const currentMonth = () => {
    const today = new Date();
    const month = today.getMonth() + 1;
    return `${month}월 예상 요금`;
  };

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
            currentMonth={currentMonth()}
            monthlyCost={monthlyCost}
            forecastExtraCost={forecastExtraCost}
            realTimePrice={realTimePrice}
            billingData={billingData}
            savingsMessage={savingsMessage}
            sseConnectionStatus={sseConnectionStatus}
            currentSlide={currentSlide}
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
        height: "280px",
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
    </div>
  );
};

export default HomeCarousel;
