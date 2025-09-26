import type { OperationsData, HouseWeeklyUsage, DeviceWeeklyUsage } from "../../domain/Operations";

export class OperationsAnalyzer {
  static calculateHouseWeeklyUsage(data: OperationsData[], userHouseId?: string): HouseWeeklyUsage {
    const weeklyAverageHours = this.calculateWeeklyAverageHours(data, userHouseId);
    return { weeklyAverageHours };
  }

  static calculateDeviceWeeklyUsage(data: OperationsData[], deviceId: string, userHouseId?: string): DeviceWeeklyUsage {
    const weeklyAverageHours = this.calculateDeviceWeeklyAverageHours(data, deviceId, userHouseId);

    // 기기 이름 찾기
    const userHouse = data[0]?.houses[0];
    const device = userHouse?.appliances.find(app => app.deviceId === deviceId);
    const deviceName = device ? this.getDeviceCategory(device.name) : "기기";

    return {
      deviceName,
      deviceId,
      weeklyAverageHours
    };
  }

  private static calculateWeeklyAverageHours(data: OperationsData[], userHouseId?: string): number {
    if (!data || data.length === 0) {
      throw new Error("분석할 데이터가 없습니다.");
    }

    // 오늘 기준 바로 전날부터 7일간 데이터 필터링
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const weeklyData = data.filter(day => {
      const dayDate = new Date(day.timestamp);
      return dayDate >= weekAgo && dayDate <= yesterday;
    });

    if (weeklyData.length === 0) {
      throw new Error("분석할 주간 데이터가 없습니다.");
    }

    // 사용자의 집 찾기 (첫 번째 집 사용)
    const userHouse = weeklyData[0]?.houses[0];
    if (!userHouse) {
      throw new Error("사용자 집 데이터를 찾을 수 없습니다.");
    }

    return this.calculateHouseWeeklyAverageHours(weeklyData, userHouse.houseId);
  }

  private static calculateDeviceWeeklyAverageHours(data: OperationsData[], deviceId: string, userHouseId?: string): number {
    if (!data || data.length === 0) {
      throw new Error("분석할 데이터가 없습니다.");
    }

    // 오늘 기준 바로 전날부터 7일간 데이터 필터링
    const today = new Date();
    const weekAgo = new Date(today);
    weekAgo.setDate(today.getDate() - 7);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const weeklyData = data.filter(day => {
      const dayDate = new Date(day.timestamp);
      return dayDate >= weekAgo && dayDate <= yesterday;
    });

    if (weeklyData.length === 0) {
      throw new Error("분석할 주간 데이터가 없습니다.");
    }

    const userHouse = weeklyData[0]?.houses[0];
    if (!userHouse) {
      throw new Error("사용자 집 데이터를 찾을 수 없습니다.");
    }

    return this.calculateSingleDeviceWeeklyAverageHours(weeklyData, userHouse.houseId, deviceId);
  }

  private static calculateHouseWeeklyAverageHours(weeklyData: OperationsData[], houseId: string): number {
    // 요일별 사용시간 저장 (0=일요일, 1=월요일, ..., 6=토요일)
    const dayOfWeekUsage: { [key: number]: number[] } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        const dailyTotal = house.appliances.reduce((daySum, appliance) => {
          const deviceHours = appliance.active_inactive.reduce((sum, isActive) => sum + isActive, 0);
          return daySum + deviceHours;
        }, 0);

        const dayOfWeek = new Date(day.timestamp).getDay();
        if (!dayOfWeekUsage[dayOfWeek]) {
          dayOfWeekUsage[dayOfWeek] = [];
        }
        dayOfWeekUsage[dayOfWeek].push(dailyTotal);
      }
    });

    // 각 요일의 평균을 구하고, 전체 요일 평균의 평균 계산
    const dayAverages: number[] = [];
    Object.values(dayOfWeekUsage).forEach(dayUsages => {
      if (dayUsages.length > 0) {
        const dayAverage = dayUsages.reduce((sum, usage) => sum + usage, 0) / dayUsages.length;
        dayAverages.push(dayAverage);
      }
    });

    const weeklyAverage = dayAverages.length > 0
      ? dayAverages.reduce((sum, avg) => sum + avg, 0) / dayAverages.length
      : 0;

    return Math.round(weeklyAverage * 100) / 100;
  }

  private static calculateSingleDeviceWeeklyAverageHours(weeklyData: OperationsData[], houseId: string, deviceId: string): number {
    // 요일별 기기 사용시간 저장
    const dayOfWeekUsage: { [key: number]: number[] } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        const device = house.appliances.find(app => app.deviceId === deviceId);
        if (device) {
          const deviceHours = device.active_inactive.reduce((sum, isActive) => sum + isActive, 0);

          const dayOfWeek = new Date(day.timestamp).getDay();
          if (!dayOfWeekUsage[dayOfWeek]) {
            dayOfWeekUsage[dayOfWeek] = [];
          }
          dayOfWeekUsage[dayOfWeek].push(deviceHours);
        }
      }
    });

    // 각 요일의 평균을 구하고, 전체 요일 평균의 평균 계산
    const dayAverages: number[] = [];
    Object.values(dayOfWeekUsage).forEach(dayUsages => {
      if (dayUsages.length > 0) {
        const dayAverage = dayUsages.reduce((sum, usage) => sum + usage, 0) / dayUsages.length;
        dayAverages.push(dayAverage);
      }
    });

    const weeklyAverage = dayAverages.length > 0
      ? dayAverages.reduce((sum, avg) => sum + avg, 0) / dayAverages.length
      : 0;

    return Math.round(weeklyAverage * 100) / 100;
  }


  private static getDeviceCategory(deviceName: string): string {
    if (deviceName.includes('세탁기')) return '세탁기';
    if (deviceName.includes('TV') || deviceName.includes('Series')) return 'TV';
    if (deviceName.includes('에어컨')) return '에어컨';
    if (deviceName.includes('냉장고')) return '냉장고';
    if (deviceName.includes('건조기')) return '건조기';
    return deviceName.replace(/삼성|LG|Samsung/g, '').trim();
  }
}