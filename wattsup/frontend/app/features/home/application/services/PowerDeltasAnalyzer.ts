import type { PowerDeltaData, WeeklyAnalysis } from "../../domain/PowerDeltas";

export class PowerDeltasAnalyzer {
  static analyzeWeeklyData(data: PowerDeltaData[], userHouseId?: string): WeeklyAnalysis {
    if (!data || data.length === 0) {
      throw new Error("분석할 데이터가 없습니다.");
    }

    // 당일 제외한 일주일 데이터 필터링 (오늘은 2025-09-26이므로 제외)
    const today = "2025-09-26";
    const weeklyData = data.filter(day => !day.timestamp.startsWith(today));

    if (weeklyData.length === 0) {
      throw new Error("분석할 주간 데이터가 없습니다.");
    }

    // 사용자의 집 찾기 (첫 번째 집 사용)
    const userHouse = weeklyData[0]?.houses[0];
    if (!userHouse) {
      throw new Error("사용자 집 데이터를 찾을 수 없습니다.");
    }

    return {
      weeklyAverageUsage: this.calculateWeeklyAverageUsage(weeklyData, userHouse.houseId),
      peakDay: this.findPeakDay(weeklyData, userHouse.houseId),
      primaryUsageHour: this.findPrimaryUsageHour(weeklyData, userHouse.houseId),
      mostUsedDevice: this.findMostUsedDevice(weeklyData, userHouse.houseId),
    };
  }

  private static calculateWeeklyAverageUsage(weeklyData: PowerDeltaData[], houseId: string): number {
    let totalUsage = 0;
    let daysCount = 0;

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        const dailyTotal = house.appliances.reduce((daySum, appliance) => {
          const applianceTotal = appliance.power_delta.reduce((sum, usage) => sum + Math.abs(usage), 0);
          return daySum + applianceTotal;
        }, 0);
        totalUsage += dailyTotal;
        daysCount++;
      }
    });

    return daysCount > 0 ? Math.round((totalUsage / daysCount) * 100) / 100 : 0;
  }

  private static findPeakDay(weeklyData: PowerDeltaData[], houseId: string): { date: string; usage: number } {
    let peakDay = { date: "", usage: 0 };

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        const dailyTotal = house.appliances.reduce((daySum, appliance) => {
          const applianceTotal = appliance.power_delta.reduce((sum, usage) => sum + Math.abs(usage), 0);
          return daySum + applianceTotal;
        }, 0);

        if (dailyTotal > peakDay.usage) {
          peakDay = {
            date: day.timestamp.split('T')[0], // YYYY-MM-DD 형식
            usage: Math.round(dailyTotal * 100) / 100
          };
        }
      }
    });

    return peakDay;
  }

  private static findPrimaryUsageHour(weeklyData: PowerDeltaData[], houseId: string): number {
    // 시간별 사용량 집계 (0-23시)
    const hourlyUsage: number[] = new Array(24).fill(0);

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        house.appliances.forEach(appliance => {
          appliance.power_delta.forEach((usage, hour) => {
            hourlyUsage[hour] += Math.abs(usage);
          });
        });
      }
    });

    // 가장 사용량이 많은 시간 찾기
    const maxUsageHour = hourlyUsage.indexOf(Math.max(...hourlyUsage));
    return maxUsageHour;
  }

  private static getDeviceCategory(deviceName: string): string {
    if (deviceName.includes('세탁기')) return '세탁기';
    if (deviceName.includes('TV') || deviceName.includes('Series')) return 'TV';
    if (deviceName.includes('에어컨')) return '에어컨';
    if (deviceName.includes('냉장고')) return '냉장고';
    if (deviceName.includes('건조기')) return '건조기';
    // 기본값 - 브랜드명 제거
    return deviceName.replace(/삼성|LG|Samsung/g, '').trim();
  }

  private static findMostUsedDevice(weeklyData: PowerDeltaData[], houseId: string): { name: string; deviceId: string; totalUsage: number } {
    const deviceUsage: { [deviceId: string]: { name: string; totalUsage: number } } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        house.appliances.forEach(appliance => {
          const dailyTotal = appliance.power_delta.reduce((sum, usage) => sum + Math.abs(usage), 0);

          if (deviceUsage[appliance.deviceId]) {
            deviceUsage[appliance.deviceId].totalUsage += dailyTotal;
          } else {
            deviceUsage[appliance.deviceId] = {
              name: appliance.name,
              totalUsage: dailyTotal
            };
          }
        });
      }
    });

    // 가장 사용량이 많은 기기 찾기
    let mostUsedDevice = { name: "", deviceId: "", totalUsage: 0 };

    Object.entries(deviceUsage).forEach(([deviceId, device]) => {
      if (device.totalUsage > mostUsedDevice.totalUsage) {
        mostUsedDevice = {
          name: this.getDeviceCategory(device.name), // 카테고리로 변환
          deviceId: deviceId,
          totalUsage: Math.round(device.totalUsage * 100) / 100
        };
      }
    });

    return mostUsedDevice;
  }
}