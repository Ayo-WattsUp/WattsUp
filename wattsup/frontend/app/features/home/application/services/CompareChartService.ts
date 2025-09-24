import { compareChartApi } from "../../infrastructure/api/compareChartApi";
import type {
  CompareChartResponse,
  CompareChartRequest,
  ChartData,
} from "../../domain/CompareChart";

export class CompareChartService {
  /**
   * 날짜 범위 계산 (오늘이 9월 16일이면 8월 1일부터 9월 16일까지)
   */
  static calculateDateRange(): { days: number; houseId?: string } {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth(); // 0-based (8월 = 7, 9월 = 8)
    const currentDay = today.getDate(); // 16일

    // 이번달 1일
    const thisMonthFirst = new Date(currentYear, currentMonth, 1);

    // 지난달 1일
    const lastMonthFirst = new Date(currentYear, currentMonth - 1, 1);

    // 지난달 마지막 날 계산
    const lastMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();

    // 실제 비교할 지난달 마지막 날 (현재 날짜와 같거나 작은 날)
    const actualLastMonthDay = Math.min(currentDay, lastMonthLastDay);

    // 지난달 실제 마지막 날
    const lastMonthLast = new Date(
      currentYear,
      currentMonth - 1,
      actualLastMonthDay
    );

    // 총 조회할 일수 계산
    const totalDays =
      Math.ceil(
        (today.getTime() - lastMonthFirst.getTime()) / (1000 * 60 * 60 * 24)
      ) + 1;

    console.log(`📅 날짜 범위 계산:`, {
      today: today.toISOString().split("T")[0],
      thisMonthFirst: thisMonthFirst.toISOString().split("T")[0],
      lastMonthFirst: lastMonthFirst.toISOString().split("T")[0],
      lastMonthLast: lastMonthLast.toISOString().split("T")[0],
      totalDays,
      actualLastMonthDay,
      lastMonthLastDay,
    });

    return { days: totalDays };
  }

  /**
   * 일별 전력 사용량 계산
   */
  static calculateDailyUsage(dayData: CompareChartResponse["data"][0]): number {
    if (!dayData.houses || dayData.houses.length === 0) {
      return 0;
    }

    // 모든 기기의 전력 사용량 합계
    return dayData.houses[0].appliances.reduce((sum, appliance) => {
      // 24시간 시간대별 전력 변화량의 합
      const dailyTotal = appliance.power_delta.reduce(
        (hourlySum, hourly) => hourlySum + hourly,
        0
      );
      return sum + dailyTotal;
    }, 0);
  }

  /**
   * 요금 계산 (kWh당 150원)
   */
  static calculateBill(wh: number): number {
    const kwh = wh / 1000; // Wh를 kWh로 변환
    const ratePerKwh = 150; // kWh당 150원
    return Math.round(kwh * ratePerKwh);
  }

  /**
   * 데이터를 지난달과 이번달로 분리
   */
  static separateMonthData(apiData: CompareChartResponse["data"]): {
    currentMonth: number[];
    previousMonth: number[];
  } {
    const currentMonth: number[] = [];
    const previousMonth: number[] = [];

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonthNum = today.getMonth();

    apiData.forEach((dayData) => {
      const date = new Date(dayData.timestamp);
      const dayYear = date.getFullYear();
      const dayMonth = date.getMonth();
      const dayDay = date.getDate();

      // 오늘 날짜까지만 처리
      if (date <= today) {
        const dailyUsage = this.calculateDailyUsage(dayData);

        // 이번달 데이터
        if (dayYear === currentYear && dayMonth === currentMonthNum) {
          currentMonth.push(dailyUsage);
        }
        // 지난달 데이터 (현재 날짜와 같거나 작은 날까지만)
        else if (
          dayYear === currentYear &&
          dayMonth === currentMonthNum - 1 &&
          dayDay <= today.getDate()
        ) {
          previousMonth.push(dailyUsage);
        }
      }
    });

    console.log(`📊 데이터 분리 결과:`, {
      currentMonth: currentMonth.length + "일",
      previousMonth: previousMonth.length + "일",
      currentMonthTotal: currentMonth.reduce((sum, usage) => sum + usage, 0),
      previousMonthTotal: previousMonth.reduce((sum, usage) => sum + usage, 0),
    });

    return { currentMonth, previousMonth };
  }

  /**
   * CompareChart 데이터 조회
   */
  static async getCompareChartData(houseId?: string): Promise<ChartData> {
    const { days } = this.calculateDateRange();

    const response = await compareChartApi.getCompareChartData({
      days,
      houseId,
    });
    const { currentMonth, previousMonth } = this.separateMonthData(
      response.data
    );

    const currentMonthTotal = currentMonth.reduce(
      (sum, usage) => sum + usage,
      0
    );
    const previousMonthTotal = previousMonth.reduce(
      (sum, usage) => sum + usage,
      0
    );

    return {
      currentMonth,
      previousMonth,
      currentMonthTotal,
      previousMonthTotal,
      currentMonthBill: this.calculateBill(currentMonthTotal),
      previousMonthBill: this.calculateBill(previousMonthTotal),
    };
  }
}
