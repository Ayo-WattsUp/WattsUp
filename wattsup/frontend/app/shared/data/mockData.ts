// 차트 색상 상수
export const CHART_COLORS = [
  "#0088FE",
  "#00C49F",
  "#FFBB28",
  "#FF8042",
  "#8884D8",
  "#82CA9D",
];

// 개별 기기 전력 사용량 데이터
export const individualApplianceUsageData = {
  // 에어컨 주간 사용량
  airConditioner: [
    { day: "월", usage: 70 },
    { day: "화", usage: 30 },
    { day: "수", usage: 50 },
    { day: "목", usage: 40 },
    { day: "금", usage: 80 },
    { day: "토", usage: 20 },
    { day: "일", usage: 40 },
  ],
  
  // 냉장고 주간 사용량
  refrigerator: [
    { day: "월", usage: 45 },
    { day: "화", usage: 42 },
    { day: "수", usage: 48 },
    { day: "목", usage: 44 },
    { day: "금", usage: 46 },
    { day: "토", usage: 43 },
    { day: "일", usage: 47 },
  ],
  
  // 세탁기 주간 사용량
  washingMachine: [
    { day: "월", usage: 15 },
    { day: "화", usage: 0 },
    { day: "수", usage: 25 },
    { day: "목", usage: 0 },
    { day: "금", usage: 20 },
    { day: "토", usage: 35 },
    { day: "일", usage: 30 },
  ],
  
  // TV 주간 사용량
  tv: [
    { day: "월", usage: 25 },
    { day: "화", usage: 30 },
    { day: "수", usage: 28 },
    { day: "목", usage: 32 },
    { day: "금", usage: 35 },
    { day: "토", usage: 40 },
    { day: "일", usage: 38 },
  ],
  
  // 조명 주간 사용량
  lighting: [
    { day: "월", usage: 20 },
    { day: "화", usage: 18 },
    { day: "수", usage: 22 },
    { day: "목", usage: 19 },
    { day: "금", usage: 21 },
    { day: "토", usage: 15 },
    { day: "일", usage: 17 },
  ],
  
  // 전자레인지 주간 사용량
  microwave: [
    { day: "월", usage: 8 },
    { day: "화", usage: 12 },
    { day: "수", usage: 6 },
    { day: "목", usage: 10 },
    { day: "금", usage: 14 },
    { day: "토", usage: 16 },
    { day: "일", usage: 9 },
  ],
};

// 기기별 차트 색상 매핑
export const applianceChartColors = {
  airConditioner: "#8B5FE8",
  refrigerator: "#00C49F", 
  washingMachine: "#FFBB28",
  tv: "#FF8042",
  lighting: "#8884D8",
  microwave: "#82CA9D",
};

// 기기 이름 매핑
export const applianceNames = {
  airConditioner: "에어컨",
  refrigerator: "냉장고",
  washingMachine: "세탁기", 
  tv: "TV",
  lighting: "조명",
  microwave: "전자레인지",
};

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

// 월별 일일 누적 전력 사용량 데이터 (9월 예시) - 부드러운 곡선
export const monthlyDailyCumulativeData = [
  {
    day: 1,
    date: "9/1",
    actualUsage: 12,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 2,
    date: "9/2",
    actualUsage: 28,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 3,
    date: "9/3",
    actualUsage: 48,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 4,
    date: "9/4",
    actualUsage: 72,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 5,
    date: "9/5",
    actualUsage: 98,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 6,
    date: "9/6",
    actualUsage: 126,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 7,
    date: "9/7",
    actualUsage: 158,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 8,
    date: "9/8",
    actualUsage: 192,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 9,
    date: "9/9",
    actualUsage: 230,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 10,
    date: "9/10",
    actualUsage: 270,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 11,
    date: "9/11",
    actualUsage: 314,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 12,
    date: "9/12",
    actualUsage: 362,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 13,
    date: "9/13",
    actualUsage: 414,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 14,
    date: "9/14",
    actualUsage: 470,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 15,
    date: "9/15",
    actualUsage: 530,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 16,
    date: "9/16",
    actualUsage: 594,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 17,
    date: "9/17",
    actualUsage: 662,
    predictedUsage: null,
    isToday: false,
  },
  {
    day: 18,
    date: "9/18",
    actualUsage: 734,
    predictedUsage: null,
    isToday: true,
  }, // 오늘
  {
    day: 19,
    date: "9/19",
    actualUsage: null,
    predictedUsage: 810,
    isToday: false,
  },
  {
    day: 20,
    date: "9/20",
    actualUsage: null,
    predictedUsage: 890,
    isToday: false,
  },
  {
    day: 21,
    date: "9/21",
    actualUsage: null,
    predictedUsage: 974,
    isToday: false,
  },
  {
    day: 22,
    date: "9/22",
    actualUsage: null,
    predictedUsage: 1062,
    isToday: false,
  },
  {
    day: 23,
    date: "9/23",
    actualUsage: null,
    predictedUsage: 1154,
    isToday: false,
  },
  {
    day: 24,
    date: "9/24",
    actualUsage: null,
    predictedUsage: 1250,
    isToday: false,
  },
  {
    day: 25,
    date: "9/25",
    actualUsage: null,
    predictedUsage: 1350,
    isToday: false,
  },
  {
    day: 26,
    date: "9/26",
    actualUsage: null,
    predictedUsage: 1454,
    isToday: false,
  },
  {
    day: 27,
    date: "9/27",
    actualUsage: null,
    predictedUsage: 1562,
    isToday: false,
  },
  {
    day: 28,
    date: "9/28",
    actualUsage: null,
    predictedUsage: 1674,
    isToday: false,
  },
  {
    day: 29,
    date: "9/29",
    actualUsage: null,
    predictedUsage: 1790,
    isToday: false,
  },
  {
    day: 30,
    date: "9/30",
    actualUsage: null,
    predictedUsage: 1910,
    isToday: false,
  },
];

// 현재 월 정보
export const currentMonthInfo = {
  month: 9,
  year: 2024,
  today: 18,
  monthName: "9월",
};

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

// 알림 데이터
export interface NotificationItem {
  id: number;
  type: 'info' | 'warning' | 'success' | 'error';
  title: string;
  message: string;
  time: string;
  isRead: boolean;
}

export const mockNotifications: NotificationItem[] = [
  {
    id: 1,
    type: 'warning',
    title: '전력 사용량 초과',
    message: '안방 TV의 전력 사용량이 평소보다 30% 높습니다.',
    time: '5분 전',
    isRead: false
  },
  {
    id: 2,
    type: 'success',
    title: '절약 목표 달성',
    message: '이번 달 전력 절약 목표를 달성했습니다!',
    time: '1시간 전',
    isRead: false
  },
  {
    id: 3,
    type: 'info',
    title: '새로운 기기 연결',
    message: '거실 에어컨이 성공적으로 연결되었습니다.',
    time: '3시간 전',
    isRead: true
  },
  {
    id: 4,
    type: 'error',
    title: '기기 연결 끊어짐',
    message: '주방 냉장고와의 연결이 불안정합니다.',
    time: '6시간 전',
    isRead: true
  }
];

// API 응답 형식 목업 데이터 - 30일간 상세 데이터
export const mockMonthlyReportData = {
  "userId": 1,
  "range": {
    "from": "2025-08-21",
    "to": "2025-09-19",
    "daysRequested": 30,
    "daysAvailable": 30
  },
  "timezone": "Asia/Seoul",
  "devices": [
    {
      "deviceId": 67890,
      "deviceName": "삼성 세탁기",
      "modelName": "WD95J9400KS",
      "manufacturer": "SAMSUNG",
      "daily": [
        { "date": "2025-08-21", "energyWh": 1250.0, "source": "mixed" },
        { "date": "2025-08-22", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-08-23", "energyWh": 1380.5, "source": "mixed" },
        { "date": "2025-08-24", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-08-25", "energyWh": 1100.2, "source": "mixed" },
        { "date": "2025-08-26", "energyWh": 1450.8, "source": "mixed" },
        { "date": "2025-08-27", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-08-28", "energyWh": 1320.4, "source": "mixed" },
        { "date": "2025-08-29", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-08-30", "energyWh": 1280.1, "source": "mixed" },
        { "date": "2025-08-31", "energyWh": 1390.7, "source": "mixed" },
        { "date": "2025-09-01", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-02", "energyWh": 1210.3, "source": "mixed" },
        { "date": "2025-09-03", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-04", "energyWh": 1340.9, "source": "mixed" },
        { "date": "2025-09-05", "energyWh": 1420.6, "source": "mixed" },
        { "date": "2025-09-06", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-07", "energyWh": 1180.2, "source": "mixed" },
        { "date": "2025-09-08", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-09", "energyWh": 1290.8, "source": "mixed" },
        { "date": "2025-09-10", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-11", "energyWh": 1350.4, "source": "mixed" },
        { "date": "2025-09-12", "energyWh": 1410.1, "source": "mixed" },
        { "date": "2025-09-13", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-14", "energyWh": 1230.7, "source": "mixed" },
        { "date": "2025-09-15", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-16", "energyWh": 1380.3, "source": "mixed" },
        { "date": "2025-09-17", "energyWh": 0.0, "source": "mixed" },
        { "date": "2025-09-18", "energyWh": 1310.9, "source": "mixed" },
        { "date": "2025-09-19", "energyWh": 1450.5, "source": "mixed" }
      ],
      "totalWh": 19686.2
    },
    {
      "deviceId": 67891,
      "deviceName": "LG 스마트TV",
      "modelName": "OLED55C1KNA",
      "manufacturer": "LG",
      "daily": [
        { "date": "2025-08-21", "energyWh": 180.5, "source": "mixed" },
        { "date": "2025-08-22", "energyWh": 220.3, "source": "mixed" },
        { "date": "2025-08-23", "energyWh": 195.8, "source": "mixed" },
        { "date": "2025-08-24", "energyWh": 210.1, "source": "mixed" },
        { "date": "2025-08-25", "energyWh": 165.4, "source": "mixed" },
        { "date": "2025-08-26", "energyWh": 245.7, "source": "mixed" },
        { "date": "2025-08-27", "energyWh": 280.2, "source": "mixed" },
        { "date": "2025-08-28", "energyWh": 190.6, "source": "mixed" },
        { "date": "2025-08-29", "energyWh": 205.9, "source": "mixed" },
        { "date": "2025-08-30", "energyWh": 175.3, "source": "mixed" },
        { "date": "2025-08-31", "energyWh": 225.8, "source": "mixed" },
        { "date": "2025-09-01", "energyWh": 240.1, "source": "mixed" },
        { "date": "2025-09-02", "energyWh": 185.4, "source": "mixed" },
        { "date": "2025-09-03", "energyWh": 200.7, "source": "mixed" },
        { "date": "2025-09-04", "energyWh": 170.2, "source": "mixed" },
        { "date": "2025-09-05", "energyWh": 255.9, "source": "mixed" },
        { "date": "2025-09-06", "energyWh": 290.6, "source": "mixed" },
        { "date": "2025-09-07", "energyWh": 195.3, "source": "mixed" },
        { "date": "2025-09-08", "energyWh": 215.8, "source": "mixed" },
        { "date": "2025-09-09", "energyWh": 180.1, "source": "mixed" },
        { "date": "2025-09-10", "energyWh": 235.4, "source": "mixed" },
        { "date": "2025-09-11", "energyWh": 260.7, "source": "mixed" },
        { "date": "2025-09-12", "energyWh": 175.2, "source": "mixed" },
        { "date": "2025-09-13", "energyWh": 190.9, "source": "mixed" },
        { "date": "2025-09-14", "energyWh": 205.6, "source": "mixed" },
        { "date": "2025-09-15", "energyWh": 220.3, "source": "mixed" },
        { "date": "2025-09-16", "energyWh": 185.8, "source": "mixed" },
        { "date": "2025-09-17", "energyWh": 250.1, "source": "mixed" },
        { "date": "2025-09-18", "energyWh": 195.4, "source": "mixed" },
        { "date": "2025-09-19", "energyWh": 210.7, "source": "mixed" }
      ],
      "totalWh": 6384.0
    },
    {
      "deviceId": 67892,
      "deviceName": "삼성 무풍에어컨",
      "modelName": "AF17TX977G2B",
      "manufacturer": "SAMSUNG",
      "daily": [
        { "date": "2025-08-21", "energyWh": 3200.5, "source": "mixed" },
        { "date": "2025-08-22", "energyWh": 2850.3, "source": "mixed" },
        { "date": "2025-08-23", "energyWh": 3450.8, "source": "mixed" },
        { "date": "2025-08-24", "energyWh": 3120.1, "source": "mixed" },
        { "date": "2025-08-25", "energyWh": 2920.4, "source": "mixed" },
        { "date": "2025-08-26", "energyWh": 3680.7, "source": "mixed" },
        { "date": "2025-08-27", "energyWh": 3820.2, "source": "mixed" },
        { "date": "2025-08-28", "energyWh": 3050.6, "source": "mixed" },
        { "date": "2025-08-29", "energyWh": 2780.9, "source": "mixed" },
        { "date": "2025-08-30", "energyWh": 3340.3, "source": "mixed" },
        { "date": "2025-08-31", "energyWh": 3580.8, "source": "mixed" },
        { "date": "2025-09-01", "energyWh": 2650.1, "source": "mixed" },
        { "date": "2025-09-02", "energyWh": 2980.4, "source": "mixed" },
        { "date": "2025-09-03", "energyWh": 3180.7, "source": "mixed" },
        { "date": "2025-09-04", "energyWh": 2890.2, "source": "mixed" },
        { "date": "2025-09-05", "energyWh": 3420.9, "source": "mixed" },
        { "date": "2025-09-06", "energyWh": 3750.6, "source": "mixed" },
        { "date": "2025-09-07", "energyWh": 2720.3, "source": "mixed" },
        { "date": "2025-09-08", "energyWh": 3080.8, "source": "mixed" },
        { "date": "2025-09-09", "energyWh": 2950.1, "source": "mixed" },
        { "date": "2025-09-10", "energyWh": 3290.4, "source": "mixed" },
        { "date": "2025-09-11", "energyWh": 3650.7, "source": "mixed" },
        { "date": "2025-09-12", "energyWh": 2580.2, "source": "mixed" },
        { "date": "2025-09-13", "energyWh": 2820.9, "source": "mixed" },
        { "date": "2025-09-14", "energyWh": 3150.6, "source": "mixed" },
        { "date": "2025-09-15", "energyWh": 3380.3, "source": "mixed" },
        { "date": "2025-09-16", "energyWh": 2910.8, "source": "mixed" },
        { "date": "2025-09-17", "energyWh": 3480.1, "source": "mixed" },
        { "date": "2025-09-18", "energyWh": 3220.4, "source": "mixed" },
        { "date": "2025-09-19", "energyWh": 3550.7, "source": "mixed" }
      ],
      "totalWh": 95140.5
    },
    {
      "deviceId": 67893,
      "deviceName": "LG 디오스 냉장고",
      "modelName": "F872SS11E",
      "manufacturer": "LG",
      "daily": [
        { "date": "2025-08-21", "energyWh": 720.5, "source": "mixed" },
        { "date": "2025-08-22", "energyWh": 735.3, "source": "mixed" },
        { "date": "2025-08-23", "energyWh": 698.8, "source": "mixed" },
        { "date": "2025-08-24", "energyWh": 742.1, "source": "mixed" },
        { "date": "2025-08-25", "energyWh": 710.4, "source": "mixed" },
        { "date": "2025-08-26", "energyWh": 755.7, "source": "mixed" },
        { "date": "2025-08-27", "energyWh": 768.2, "source": "mixed" },
        { "date": "2025-08-28", "energyWh": 715.6, "source": "mixed" },
        { "date": "2025-08-29", "energyWh": 728.9, "source": "mixed" },
        { "date": "2025-08-30", "energyWh": 694.3, "source": "mixed" },
        { "date": "2025-08-31", "energyWh": 748.8, "source": "mixed" },
        { "date": "2025-09-01", "energyWh": 762.1, "source": "mixed" },
        { "date": "2025-09-02", "energyWh": 705.4, "source": "mixed" },
        { "date": "2025-09-03", "energyWh": 719.7, "source": "mixed" },
        { "date": "2025-09-04", "energyWh": 688.2, "source": "mixed" },
        { "date": "2025-09-05", "energyWh": 751.9, "source": "mixed" },
        { "date": "2025-09-06", "energyWh": 764.6, "source": "mixed" },
        { "date": "2025-09-07", "energyWh": 712.3, "source": "mixed" },
        { "date": "2025-09-08", "energyWh": 725.8, "source": "mixed" },
        { "date": "2025-09-09", "energyWh": 697.1, "source": "mixed" },
        { "date": "2025-09-10", "energyWh": 739.4, "source": "mixed" },
        { "date": "2025-09-11", "energyWh": 752.7, "source": "mixed" },
        { "date": "2025-09-12", "energyWh": 708.2, "source": "mixed" },
        { "date": "2025-09-13", "energyWh": 721.9, "source": "mixed" },
        { "date": "2025-09-14", "energyWh": 736.6, "source": "mixed" },
        { "date": "2025-09-15", "energyWh": 743.3, "source": "mixed" },
        { "date": "2025-09-16", "energyWh": 695.8, "source": "mixed" },
        { "date": "2025-09-17", "energyWh": 757.1, "source": "mixed" },
        { "date": "2025-09-18", "energyWh": 714.4, "source": "mixed" },
        { "date": "2025-09-19", "energyWh": 729.7, "source": "mixed" }
      ],
      "totalWh": 21837.1
    }
  ],
  "summary": {
    "totalWh": 143047.8,
    "deviceCount": 4,
    "daysRequested": 30,
    "daysAvailable": 30
  }
};
