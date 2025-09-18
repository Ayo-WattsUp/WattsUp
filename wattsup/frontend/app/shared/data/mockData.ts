// 차트 색상 상수
export const CHART_COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82CA9D",
];

// 월별 전력 사용량 데이터
export const monthlyUsageData = [
  { name: "1월", 전력사용량: 400, 예상사용량: 380 },
  { name: "2월", 전력사용량: 300, 예상사용량: 320 },
  { name: "3월", 전력사용량: 200, 예상사용량: 250 },
  { name: "4월", 전력사용량: 278, 예상사용량: 290 },
  { name: "5월", 전력사용량: 189, 예상사용량: 200 },
  { name: "6월", 전력사용량: 239, 예상사용량: 220 },
  { name: "7월", 전력사용량: 349, 예상사용량: 330 },
];

// 가전제품별 사용량 데이터
export const applianceUsageData = [
  { name: "에어컨", 사용량: 45, 비용: 38000 },
  { name: "냉장고", 사용량: 30, 비용: 25000 },
  { name: "세탁기", 사용량: 20, 비용: 17000 },
  { name: "TV", 사용량: 15, 비용: 12000 },
  { name: "조명", 사용량: 10, 비용: 8000 },
  { name: "기타", 사용량: 25, 비용: 20000 },
];

// 전력 사용 비율 데이터
export const powerUsageRatioData = [
  { name: "에어컨", value: 35, color: "#0088FE" },
  { name: "냉장고", value: 25, color: "#00C49F" },
  { name: "세탁기", value: 15, color: "#FFBB28" },
  { name: "TV", value: 12, color: "#FF8042" },
  { name: "조명", value: 8, color: "#8884D8" },
  { name: "기타", value: 5, color: "#82CA9D" },
];

// 시간대별 전력 사용량 데이터
export const hourlyPowerData = [
  { hour: 0, usage: 2.1 },
  { hour: 1, usage: 1.8 },
  { hour: 2, usage: 1.5 },
  { hour: 3, usage: 1.2 },
  { hour: 4, usage: 1.0 },
  { hour: 5, usage: 1.3 },
  { hour: 6, usage: 2.5 },
  { hour: 7, usage: 4.2 },
  { hour: 8, usage: 5.8 },
  { hour: 9, usage: 6.1 },
  { hour: 10, usage: 5.9 },
  { hour: 11, usage: 6.3 },
  { hour: 12, usage: 7.2 },
  { hour: 13, usage: 8.1 },
  { hour: 14, usage: 7.8 },
  { hour: 15, usage: 7.5 },
  { hour: 16, usage: 6.9 },
  { hour: 17, usage: 8.5, isPeak: true },
  { hour: 18, usage: 9.2, isPeak: true },
  { hour: 19, usage: 8.8, isPeak: true },
  { hour: 20, usage: 7.1 },
  { hour: 21, usage: 5.4 },
  { hour: 22, usage: 4.2 },
  { hour: 23, usage: 3.1 },
];

// 전력 사용량 요약 데이터
export const powerUsageSummary = {
  currentUsage: 125.3,
  previousUsage: 118.7,
  unit: "kWh",
  period: "이번 달",
};

// 피크/오프피크 시간대 데이터
export const peakOffPeakData = {
  peakHours: {
    start: 17,
    end: 19,
    usage: 26.5,
  },
  offPeakHours: {
    start: 0,
    end: 16,
    usage: 98.8,
  },
  totalCost: 18750,
  averageDailyUsage: 125.3,
};

// 홈 디바이스 데이터
export const homeDeviceData = [
  { id: 1, name: "에어컨", isOn: true },
  { id: 2, name: "냉장고", isOn: true },
  { id: 3, name: "세탁기", isOn: false },
  { id: 4, name: "TV", isOn: true },
  { id: 5, name: "전자레인지", isOn: false },
  { id: 6, name: "청소기", isOn: false },
];

// 기기 관리 페이지용 기기 데이터
export const applianceDeviceData = [
  { id: 1, name: "LG 디오스 냉장고", category: "냉장고", isOn: true, power: "150W" },
  { id: 2, name: "삼성 무풍에어컨", category: "에어컨", isOn: false, power: "2200W" },
  { id: 3, name: "LG 트롬 세탁기", category: "세탁기", isOn: false, power: "500W" },
  { id: 4, name: "삼성 QLED TV", category: "TV", isOn: true, power: "120W" },
  { id: 5, name: "위니아 김치냉장고", category: "냉장고", isOn: true, power: "80W" },
  { id: 6, name: "캐리어 에어컨", category: "에어컨", isOn: false, power: "1800W" },
];

// 찜한 기기 데이터
export const wishlistDeviceData = [
  { id: 1, name: "삼성 비스포크 냉장고", category: "냉장고" },
  { id: 2, name: "삼성 무풍에어컨 2024", category: "에어컨" },
  { id: 3, name: "삼성 워블 세탁기", category: "세탁기" },
  { id: 4, name: "삼성 Neo QLED TV", category: "TV" },
];

// 홈 카드 데이터
export const homeCardData = {
  monthlyExpectedBill: 76300, // 9월 예상 요금 (원)
  previousMonthBill: 85500, // 8월 요금 (원)
  currency: "원",
  getSavingsInfo: function() {
    const difference = this.previousMonthBill - this.monthlyExpectedBill;
    const isSaving = difference > 0;
    const amount = Math.abs(difference);

    return {
      isSaving,
      amount,
      message: isSaving ? `${amount.toLocaleString()}원 절약` : `${amount.toLocaleString()}원 낭비`
    };
  },
  getComparisonImage: function() {
    const { amount } = this.getSavingsInfo();

    // 금액 대역별 이미지 매핑
    if (amount >= 9000 && amount < 10000) {
      return "/images/bulgogi-burger-set.png"; // 불고기 버거 세트
    }
    // 추후 다른 대역 추가 가능
    return "/images/default-comparison.png";
  }
};

// 일별 사용 패턴 데이터 (1일~18일)
export const dailyUsageData = {
  currentMonth: [
    3200, 2800, 3100, 2900, 3300, 3500, 2700, // 1-7일
    3000, 3400, 2600, 3200, 3100, 2900, 3300, // 8-14일
    3400, 2800, 3000, 3200 // 15-18일
  ],
  previousMonth: [
    3800, 3400, 3600, 3300, 3900, 4100, 3200, // 1-7일 (지난달)
    3500, 3700, 3100, 3600, 3800, 3400, 3900, // 8-14일 (지난달)
    4000, 3300, 3500, 3700 // 15-18일 (지난달)
  ],
  getCurrentMonthTotal: function() {
    return this.currentMonth.reduce((sum, value) => sum + value, 0);
  },
  getPreviousMonthTotal: function() {
    return this.previousMonth.reduce((sum, value) => sum + value, 0);
  }
};
