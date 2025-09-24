import type { MonthlyReportResponse } from "../types/chartTypes";

interface MonthlyData {
  day: number;
  date: string;
  actualUsage: number | null;
  predictedUsage: number | null;
  isToday: boolean;
}

/**
 * mockMonthlyReportData를 HourlyChart용 월간 누적 데이터로 변환
 * 1일부터 전날까지의 실제 누적 사용량을 계산
 */
export function convertToMonthlyData(
  data: MonthlyReportResponse,
  baseDate: string
): MonthlyData[] {
  const result: MonthlyData[] = [];

  // baseDate를 기준으로 월의 첫날과 마지막날 계산
  const base = new Date(baseDate + "T00:00:00+09:00"); // 한국 시간
  const year = base.getFullYear();
  const month = base.getMonth();

  // 해당 월의 첫날과 마지막날
  // const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const totalDaysInMonth = lastDay.getDate();

  // 어제까지의 날짜 (baseDate가 어제)
  const yesterdayDate = new Date(base);
  const todayDate = new Date(base);
  todayDate.setDate(base.getDate() + 1);

  // 각 기기의 일별 사용량을 누적하여 계산
  const dailyTotals: { [date: string]: number } = {};

  // 모든 기기의 데이터를 순회하며 일별 총합 계산
  data.devices.forEach((device) => {
    device.daily.forEach((dailyData) => {
      const dateKey = dailyData.date;
      if (!dailyTotals[dateKey]) {
        dailyTotals[dateKey] = 0;
      }
      dailyTotals[dateKey] += dailyData.energyWh;
    });
  });

  // 월간 누적 데이터 생성 (1일부터 해당 월 마지막날까지)
  let cumulativeUsage = 0;

  for (let day = 1; day <= totalDaysInMonth; day++) {
    const currentDate = new Date(year, month, day);
    const dateString = currentDate.toISOString().split("T")[0];

    // 해당 날짜의 총 사용량
    const dayUsage = dailyTotals[dateString] || 0;

    // 어제까지는 실제 데이터, 오늘부터는 null (예측은 나중에 추가)
    const isBeforeToday = currentDate <= yesterdayDate;
    const isToday = currentDate.toDateString() === todayDate.toDateString();

    // 어제까지만 누적 계산
    if (isBeforeToday) {
      cumulativeUsage += dayUsage;
    }

    result.push({
      day,
      date: dateString,
      actualUsage: isBeforeToday ? cumulativeUsage : null,
      predictedUsage: null, // 예측 데이터는 나중에 API로 추가
      isToday,
    });
  }

  return result;
}

/**
 * 월간 데이터에서 최대 사용량 계산
 */
export function calculateMaxUsage(monthlyData: MonthlyData[]): number {
  const maxActual = Math.max(
    ...monthlyData
      .map((d) => d.actualUsage)
      .filter((usage): usage is number => usage !== null)
  );

  const maxPredicted = Math.max(
    ...monthlyData
      .map((d) => d.predictedUsage)
      .filter((usage): usage is number => usage !== null)
  );

  return Math.max(maxActual, maxPredicted, 0);
}

/**
 * 현재 월 정보 계산
 */
export function getCurrentMonthInfo(baseDate: string): {
  monthName: string;
  today: number;
} {
  const base = new Date(baseDate + "T00:00:00+09:00");
  const todayDate = new Date(base);
  todayDate.setDate(base.getDate() + 1); // baseDate는 어제이므로 오늘은 +1

  const monthName = (todayDate.getMonth() + 1).toString();
  const today = todayDate.getDate();

  return {
    monthName,
    today,
  };
}
