import { billingForecastApi } from "../../infrastructure/api/billingForecastApi";
import type { BillingForecastResponse } from "../../domain/BillingForecast";

export class BillingService {
  /**
   * 예상 요금 조회
   */
  static async getBillingForecast(
    deviceId: number
  ): Promise<BillingForecastResponse> {
    return await billingForecastApi.getBillingForecast(deviceId);
  }

  /**
   * 단순 요금제 계산 (kWh당 150원)
   */
  static calculateElectricityBill(kwh: number): number {
    const ratePerKwh = 150;
    return Math.round(kwh * ratePerKwh);
  }

  /**
   * 절약 정보 계산
   */
  static calculateSavingsInfo(expectedAmount: number, previousAmount: number) {
    const savings = previousAmount - expectedAmount;
    const isSaving = savings > 0;
    const amount = Math.abs(savings);

    return {
      isSaving,
      amount,
      message: isSaving
        ? `${amount.toLocaleString()}원 절약`
        : `${amount.toLocaleString()}원 낭비`,
    };
  }

  /**
   * 비교 이미지 선택
   */
  static getComparisonImage(amount: number): string {
    if (amount >= 9000 && amount < 10000) {
      return "/images/bulgogi-burger-set.png";
    }
    return "/images/default-comparison.png";
  }
}
