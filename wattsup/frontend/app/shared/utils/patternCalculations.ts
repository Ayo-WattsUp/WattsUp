import type {
  MonthlyReportResponse,
  DailyEnergyData,
} from "../types/chartTypes";

// 요일 한글 매핑
const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

// 날짜를 요일로 변환하는 함수
function getDateToDay(dateString: string): string {
  const date = new Date(dateString);
  return DAY_NAMES[date.getDay()];
}

// 기준일로부터 지난 7일간의 데이터를 가져오는 함수
function getLastWeekData(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): DailyEnergyData[] {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6); // 7일 전 (기준일 포함해서 7일)

  const weekData: DailyEnergyData[] = [];

  // 모든 기기의 데이터를 날짜별로 합산
  const dateMap = new Map<string, number>();

  data.devices.forEach((device) => {
    device.daily.forEach((daily) => {
      const dailyDate = new Date(daily.date);
      if (dailyDate >= weekAgo && dailyDate <= base) {
        const existing = dateMap.get(daily.date) || 0;
        dateMap.set(daily.date, existing + daily.energyWh);
      }
    });
  });

  // Map을 배열로 변환
  dateMap.forEach((totalWh, date) => {
    weekData.push({
      date,
      energyWh: totalWh,
      source: "mixed",
    });
  });

  return weekData.sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );
}

// 주간 평균 사용시간 계산 (기기별 사용시간 합산)
export function calculateWeeklyAverageUsageHours(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): number {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  // 기기별 정격전력 (W) - 실제 사용량에 기반한 추정값
  const devicePowerMap: { [key: string]: number } = {
    "삼성 세탁기": 600, // 세탁기 평균 600W
    "LG 스마트TV": 120, // TV 평균 120W
    "삼성 무풍에어컨": 1800, // 에어컨 평균 1800W
    "LG 디오스 냉장고": 150, // 냉장고 평균 150W
  };

  let totalWeeklyHours = 0;

  data.devices.forEach((device) => {
    const devicePower = devicePowerMap[device.deviceName] || 500; // 기본값 500W
    let weeklyWh = 0;

    device.daily.forEach((daily) => {
      const dailyDate = new Date(daily.date);
      if (dailyDate >= weekAgo && dailyDate <= base) {
        weeklyWh += daily.energyWh;
      }
    });

    // 각 기기의 주간 사용시간 계산: 사용량(Wh) / 정격전력(W) = 시간
    const deviceWeeklyHours = weeklyWh / devicePower;
    totalWeeklyHours += deviceWeeklyHours;
  });

  // 일평균 사용시간 계산
  const dailyAverageHours = totalWeeklyHours / 7;

  return Math.round(dailyAverageHours * 10) / 10; // 소수점 첫째자리까지
}

// 가장 많이 사용한 요일 계산
export function calculateMostUsedDayOfWeek(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): { day: string; usage: number } {
  const weekData = getLastWeekData(data, baseDate);

  // 요일별 사용량 집계
  const dayUsage = new Map<string, number>();

  weekData.forEach((daily) => {
    const dayName = getDateToDay(daily.date);
    const existing = dayUsage.get(dayName) || 0;
    dayUsage.set(dayName, existing + daily.energyWh);
  });

  // 가장 많이 사용한 요일 찾기
  let maxDay = "";
  let maxUsage = 0;

  dayUsage.forEach((usage, day) => {
    if (usage > maxUsage) {
      maxUsage = usage;
      maxDay = day;
    }
  });

  return { day: maxDay, usage: Math.round(maxUsage) };
}

// 가장 많이 사용한 기기 계산 (지난 7일 기준)
export function calculateMostUsedDevice(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): { deviceName: string; usage: number } {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  const deviceUsage = new Map<string, number>();

  data.devices.forEach((device) => {
    let weeklyUsage = 0;

    device.daily.forEach((daily) => {
      const dailyDate = new Date(daily.date);
      if (dailyDate >= weekAgo && dailyDate <= base) {
        weeklyUsage += daily.energyWh;
      }
    });

    deviceUsage.set(device.deviceName, weeklyUsage);
  });

  // 가장 많이 사용한 기기 찾기
  let maxDevice = "";
  let maxUsage = 0;

  deviceUsage.forEach((usage, deviceName) => {
    if (usage > maxUsage) {
      maxUsage = usage;
      maxDevice = deviceName;
    }
  });

  return { deviceName: maxDevice, usage: Math.round(maxUsage) };
}

// 요일별 사용량 계산 (차트용)
export function calculateDayOfWeekUsage(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): { day: string; usage: number }[] {
  const weekData = getLastWeekData(data, baseDate);

  // 요일별 사용량 집계
  const dayUsage = new Map<string, number>();

  weekData.forEach((daily) => {
    const dayName = getDateToDay(daily.date);
    const existing = dayUsage.get(dayName) || 0;
    dayUsage.set(dayName, existing + daily.energyWh);
  });

  // 월~일 순서로 정렬
  const orderedDays = ["월", "화", "수", "목", "금", "토", "일"];

  return orderedDays.map((day) => ({
    day,
    usage: Math.round(dayUsage.get(day) || 0),
  }));
}

// 기기별 주간 사용량 계산 (차트용)
export function calculateDeviceWeeklyUsage(
  data: MonthlyReportResponse,
  baseDate: string = "2025-09-19"
): { deviceName: string; usage: number }[] {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  return data.devices
    .map((device) => {
      let weeklyUsage = 0;

      device.daily.forEach((daily) => {
        const dailyDate = new Date(daily.date);
        if (dailyDate >= weekAgo && dailyDate <= base) {
          weeklyUsage += daily.energyWh;
        }
      });

      return {
        deviceName: device.deviceName,
        usage: Math.round(weeklyUsage),
      };
    })
    .sort((a, b) => b.usage - a.usage); // 사용량 내림차순 정렬
}

// 개별 기기 주간 평균 사용시간 계산
export function calculateSingleDeviceWeeklyAverageHours(
  data: MonthlyReportResponse,
  deviceName: string,
  baseDate: string
): number {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  const device = data.devices.find((d) => d.deviceName === deviceName);
  if (!device) return 0;

  // 기기별 정격전력 (W)
  const devicePowerMap: { [key: string]: number } = {
    "삼성 세탁기": 600,
    "LG 스마트TV": 120,
    "삼성 무풍에어컨": 1800,
    "LG 디오스 냉장고": 150,
  };

  const devicePower = devicePowerMap[device.deviceName] || 500;
  let weeklyWh = 0;

  device.daily.forEach((daily) => {
    const dailyDate = new Date(daily.date);
    if (dailyDate >= weekAgo && dailyDate <= base) {
      weeklyWh += daily.energyWh;
    }
  });

  const weeklyHours = weeklyWh / devicePower;
  const dailyAverageHours = weeklyHours / 7;

  return Math.round(dailyAverageHours * 10) / 10;
}

// 개별 기기 가장 많이 사용한 요일 계산
export function calculateSingleDeviceMostUsedDay(
  data: MonthlyReportResponse,
  deviceName: string,
  baseDate: string
): { day: string; usage: number } {
  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  const device = data.devices.find((d) => d.deviceName === deviceName);
  if (!device) return { day: "월", usage: 0 };

  // 요일별 사용량 집계
  const dayUsage = new Map<string, number>();

  device.daily.forEach((daily) => {
    const dailyDate = new Date(daily.date);
    if (dailyDate >= weekAgo && dailyDate <= base) {
      const dayName = getDateToDay(daily.date);
      const existing = dayUsage.get(dayName) || 0;
      dayUsage.set(dayName, existing + daily.energyWh);
    }
  });

  // 가장 많이 사용한 요일 찾기
  let maxDay = "";
  let maxUsage = 0;

  dayUsage.forEach((usage, day) => {
    if (usage > maxUsage) {
      maxUsage = usage;
      maxDay = day;
    }
  });

  return { day: maxDay || "월", usage: Math.round(maxUsage) };
}

// 기기 카테고리 이름 추출
export function getDeviceCategory(deviceName: string): string {
  if (deviceName.includes("세탁기")) return "세탁기";
  if (deviceName.includes("TV") || deviceName.includes("스마트TV")) return "TV";
  if (deviceName.includes("에어컨")) return "에어컨";
  if (deviceName.includes("냉장고")) return "냉장고";
  return deviceName.replace(/삼성|LG/g, "").trim();
}

// 기기 효율성 계산 (표준 대비 효율성)
export function calculateDeviceEfficiency(
  data: MonthlyReportResponse,
  deviceName: string,
  baseDate: string
): string {
  const device = data.devices.find((d) => d.deviceName === deviceName);
  if (!device) return "보통";

  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  // 기기별 표준 효율 기준 (일평균 Wh)
  const standardUsage: { [key: string]: number } = {
    "삼성 세탁기": 1000, // 세탁기 표준: 1000Wh/일
    "LG 스마트TV": 250, // TV 표준: 250Wh/일
    "삼성 무풍에어컨": 4000, // 에어컨 표준: 4000Wh/일
    "LG 디오스 냉장고": 800, // 냉장고 표준: 800Wh/일
  };

  const standard = standardUsage[device.deviceName] || 1000;

  // 주간 평균 일일 사용량 계산
  let weeklyUsage = 0;
  let usageDays = 0;

  device.daily.forEach((daily) => {
    const dailyDate = new Date(daily.date);
    if (dailyDate >= weekAgo && dailyDate <= base) {
      weeklyUsage += daily.energyWh;
      usageDays++;
    }
  });

  const avgDailyUsage = usageDays > 0 ? weeklyUsage / usageDays : 0;
  const efficiency = avgDailyUsage / standard;

  // 효율성 등급 결정
  if (efficiency <= 0.8)
    return "우수"; // 표준의 80% 이하
  else if (efficiency <= 1.0)
    return "양호"; // 표준의 100% 이하
  else if (efficiency <= 1.2)
    return "보통"; // 표준의 120% 이하
  else return "개선필요"; // 표준의 120% 초과
}

// 기기 사용 패턴 분석 (규칙성)
export function calculateUsagePattern(
  data: MonthlyReportResponse,
  deviceName: string,
  baseDate: string
): string {
  const device = data.devices.find((d) => d.deviceName === deviceName);
  if (!device) return "불규칙";

  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  // 주간 사용량 데이터 수집
  const dailyUsages: number[] = [];

  device.daily.forEach((daily) => {
    const dailyDate = new Date(daily.date);
    if (dailyDate >= weekAgo && dailyDate <= base) {
      dailyUsages.push(daily.energyWh);
    }
  });

  if (dailyUsages.length < 5) return "불규칙";

  // 변동 계수 계산 (표준편차 / 평균)
  const mean =
    dailyUsages.reduce((sum, usage) => sum + usage, 0) / dailyUsages.length;
  const variance =
    dailyUsages.reduce((sum, usage) => sum + Math.pow(usage - mean, 2), 0) /
    dailyUsages.length;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = mean > 0 ? stdDev / mean : 1;

  // 기기별 패턴 특성 고려
  if (deviceName.includes("냉장고")) {
    // 냉장고는 24시간 가동이므로 더 엄격한 기준
    if (coefficientOfVariation <= 0.15) return "매우규칙적";
    else if (coefficientOfVariation <= 0.25) return "규칙적";
    else return "불규칙";
  } else if (deviceName.includes("세탁기")) {
    // 세탁기는 간헐적 사용이 정상
    const nonZeroDays = dailyUsages.filter((usage) => usage > 100).length;
    const usageFrequency = nonZeroDays / dailyUsages.length;

    if (usageFrequency >= 0.4 && usageFrequency <= 0.7) return "규칙적";
    else if (usageFrequency >= 0.3) return "보통";
    else return "불규칙";
  } else {
    // TV, 에어컨 등 일반적인 패턴
    if (coefficientOfVariation <= 0.3) return "규칙적";
    else if (coefficientOfVariation <= 0.5) return "보통";
    else return "불규칙";
  }
}

// 차트용 기기별 주간 데이터 변환 (지난 7일)
export function convertDeviceDataForChart(
  data: MonthlyReportResponse,
  deviceName: string,
  baseDate: string
): {
  chartData: { day: string; usage: number }[];
  dateRange: string;
} {
  const device = data.devices.find((d) => d.deviceName === deviceName);
  if (!device) return { chartData: [], dateRange: "" };

  const base = new Date(baseDate);
  const weekAgo = new Date(base);
  weekAgo.setDate(base.getDate() - 6);

  // 요일별 사용량 집계
  const dayUsage = new Map<string, number>();
  const actualDates: Date[] = [];

  device.daily.forEach((daily) => {
    const dailyDate = new Date(daily.date);
    if (dailyDate >= weekAgo && dailyDate <= base) {
      const dayName = getDateToDay(daily.date);
      const existing = dayUsage.get(dayName) || 0;
      dayUsage.set(dayName, existing + daily.energyWh);
      actualDates.push(dailyDate);
    }
  });

  // 실제 데이터가 있는 날짜들을 시간순으로 정렬
  actualDates.sort((a, b) => a.getTime() - b.getTime());

  // 시간순으로 요일 배열 생성
  const orderedDays: string[] = [];
  actualDates.forEach((date) => {
    const dayName = getDateToDay(date.toISOString().split("T")[0]);
    if (!orderedDays.includes(dayName)) {
      orderedDays.push(dayName);
    }
  });

  const chartData = orderedDays.map((day) => ({
    day,
    usage: Math.round((dayUsage.get(day) || 0) / 100), // Wh를 100으로 나누어 차트에 맞는 스케일로 조정
  }));

  // 날짜 범위 생성 (MM.DD ~ MM.DD)
  const formatDate = (date: Date) => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${month}.${day}`;
  };

  const dateRange = `${formatDate(weekAgo)} ~ ${formatDate(base)}`;

  return { chartData, dateRange };
}
