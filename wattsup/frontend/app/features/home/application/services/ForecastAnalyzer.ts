import type { ForecastDataDto } from "../../infrastructure/dto/ForecastDto";

export interface ForecastChartData {
  date: string;
  usage: number;
  isPredicted: boolean; // 예측 데이터인지 실제 데이터인지 구분
}

export interface DeviceForecastData {
  deviceId: string;
  deviceName: string;
  chartData: ForecastChartData[];
  totalPredictedUsage: number;
}

export class ForecastAnalyzer {
  /**
   * 예측 데이터를 차트용 데이터로 변환
   */
  static processForecastData(
    forecastData: ForecastDataDto[],
    userDevices: any[],
    currentDate: string
  ): DeviceForecastData[] {
    console.log("🔮 예측 데이터 처리 시작:", {
      forecastDataLength: forecastData.length,
      userDevicesLength: userDevices.length,
      currentDate,
    });

    const result: DeviceForecastData[] = [];

    // 사용자 기기 목록에서 예측 데이터와 매칭
    userDevices.forEach((device) => {
      const forecast = forecastData.find(
        (f) => f.device_id === device.stDeviceId
      );

      if (forecast) {
        const chartData: ForecastChartData[] = [];
        let totalPredictedUsage = 0;

        // 예측 데이터의 날짜별 사용량을 차트 데이터로 변환
        Object.entries(forecast.days).forEach(([date, usage]) => {
          const isPredicted = new Date(date) > new Date(currentDate);

          chartData.push({
            date,
            usage: Math.round(usage * 100) / 100, // 소수점 2자리로 반올림
            isPredicted,
          });

          if (isPredicted) {
            totalPredictedUsage += usage;
          }
        });

        // 날짜순으로 정렬
        chartData.sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        result.push({
          deviceId: device.stDeviceId,
          deviceName: device.deviceName,
          chartData,
          totalPredictedUsage: Math.round(totalPredictedUsage * 100) / 100,
        });

        console.log(`📊 ${device.deviceName} 예측 데이터 처리 완료:`, {
          chartDataLength: chartData.length,
          totalPredictedUsage,
        });
      }
    });

    console.log("🔮 예측 데이터 처리 완료:", result.length, "개 기기");
    return result;
  }

  /**
   * 특정 기기의 예측 데이터만 반환
   */
  static getDeviceForecast(
    forecastData: ForecastDataDto[],
    deviceId: string,
    currentDate: string
  ): DeviceForecastData | null {
    const forecast = forecastData.find((f) => f.device_id === deviceId);

    if (!forecast) {
      return null;
    }

    const chartData: ForecastChartData[] = [];
    let totalPredictedUsage = 0;

    Object.entries(forecast.days).forEach(([date, usage]) => {
      const isPredicted = new Date(date) > new Date(currentDate);

      chartData.push({
        date,
        usage: Math.round(usage * 100) / 100,
        isPredicted,
      });

      if (isPredicted) {
        totalPredictedUsage += usage;
      }
    });

    chartData.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    return {
      deviceId: forecast.device_id,
      deviceName: forecast.name,
      chartData,
      totalPredictedUsage: Math.round(totalPredictedUsage * 100) / 100,
    };
  }
}
