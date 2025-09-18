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
