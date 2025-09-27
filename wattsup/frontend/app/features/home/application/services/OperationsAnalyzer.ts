import type { OperationsData, HouseWeeklyUsage, DeviceWeeklyUsage } from "../../domain/Operations";

export class OperationsAnalyzer {
  static calculateHouseWeeklyUsage(data: OperationsData[], userHouseId?: string): HouseWeeklyUsage {
    const weeklyAverageHours = this.calculateWeeklyAverageHours(data, userHouseId);
    return { weeklyAverageHours };
  }

  // 내 기기 목록에 매칭되는 기기들만 필터링
  private static filterMyDevices(appliances: any[]): any[] {
    const targetCategories = ['tv', 'washer', 'dryer', 'air conditioner', 'airconditioner'];

    return appliances.filter(appliance => {
      const name = appliance.name?.toLowerCase() || '';
      return targetCategories.some(category => name.includes(category));
    });
  }

  static calculateDeviceWeeklyUsage(data: OperationsData[], deviceId: string, userHouseId?: string): DeviceWeeklyUsage {
    const weeklyAverageHours = this.calculateDeviceWeeklyAverageHours(data, deviceId, userHouseId);
    const peakHour = this.calculateDevicePeakHour(data, deviceId, userHouseId);
    const mostUsedDay = this.calculateDeviceMostUsedDay(data, deviceId, userHouseId);
    const efficiency = this.calculateDeviceEfficiency(data, deviceId, userHouseId);
    const { chartData, dateRange } = this.calculateDeviceChartData(data, deviceId, userHouseId);

    // 기기 이름 찾기
    const userHouse = data[0]?.houses[0];
    const device = userHouse?.appliances.find(app => app.deviceId === deviceId);
    const deviceName = device ? this.getDeviceCategory(device.name) : "기기";

    return {
      deviceName,
      deviceId,
      weeklyAverageHours,
      peakHour,
      mostUsedDay,
      efficiency,
      chartData,
      dateRange
    };
  }

  private static calculateWeeklyAverageHours(data: OperationsData[], userHouseId: string = "H019"): number {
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

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(house => house.houseId === userHouseId);
    if (!userHouse) {
      throw new Error(`houseId ${userHouseId}에 해당하는 집 데이터를 찾을 수 없습니다.`);
    }

    return this.calculateHouseWeeklyAverageHours(weeklyData, userHouseId);
  }

  private static calculateDeviceWeeklyAverageHours(data: OperationsData[], deviceId: string, userHouseId: string = "H019"): number {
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

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(house => house.houseId === userHouseId);
    if (!userHouse) {
      throw new Error(`houseId ${userHouseId}에 해당하는 집 데이터를 찾을 수 없습니다.`);
    }

    return this.calculateSingleDeviceWeeklyAverageHours(weeklyData, userHouseId, deviceId);
  }

  private static calculateHouseWeeklyAverageHours(weeklyData: OperationsData[], houseId: string): number {
    // 요일별 사용시간 저장 (0=일요일, 1=월요일, ..., 6=토요일)
    const dayOfWeekUsage: { [key: number]: number[] } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        const dailyTotal = myDevices.reduce((daySum, appliance) => {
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

  private static calculateDevicePeakHour(data: OperationsData[], deviceId: string, userHouseId: string = "H019"): number {
    if (!data || data.length === 0) {
      return 15; // 기본값: 오후 3시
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
      return 15; // 기본값: 오후 3시
    }

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(house => house.houseId === userHouseId);
    if (!userHouse) {
      return 15; // 기본값: 오후 3시
    }

    // 시간별 활성화 횟수 집계 (0-23시)
    const hourlyUsage: number[] = new Array(24).fill(0);

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === userHouseId);
      if (house) {
        const device = house.appliances.find(app => app.deviceId === deviceId);
        if (device && device.active_inactive && device.active_inactive.length === 24) {
          // 각 시간대별 활성화 상태를 누적
          device.active_inactive.forEach((isActive, hour) => {
            hourlyUsage[hour] += isActive;
          });
        }
      }
    });

    // 가장 많이 활성화된 시간 찾기
    let maxUsage = 0;
    let peakHour = 15; // 기본값: 오후 3시

    hourlyUsage.forEach((usage, hour) => {
      if (usage > maxUsage) {
        maxUsage = usage;
        peakHour = hour;
      }
    });

    return peakHour;
  }

  private static calculateDeviceMostUsedDay(data: OperationsData[], deviceId: string, userHouseId: string = "H019"): { day: string; usage: number } {
    if (!data || data.length === 0) {
      return { day: "월", usage: 0 };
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
      return { day: "월", usage: 0 };
    }

    // 요일별 전력 소비량 집계 (전력 소비량 기준으로 변경)
    const dayUsage: { [key: string]: number } = {};
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === userHouseId);
      if (house) {
        const device = house.appliances.find(app => app.deviceId === deviceId);
        if (device && device.active_inactive && device.active_inactive.length === 24) {
          // 전력 소비량 기준: active_inactive와 power_consumption을 조합
          // 하루 중 켜진 시간의 비율에 따라 전력 소비량 계산
          const totalActiveHours = device.active_inactive.reduce((sum, isActive) => sum + isActive, 0);
          const dailyPowerUsage = totalActiveHours > 0 ?
            (device.power_consumption * totalActiveHours / 24) : 0;

          const dayOfWeek = new Date(day.timestamp).getDay();
          const dayName = dayNames[dayOfWeek];

          if (!dayUsage[dayName]) {
            dayUsage[dayName] = 0;
          }
          dayUsage[dayName] += dailyPowerUsage;
        }
      }
    });

    // 가장 많이 전력을 소비한 요일 찾기
    let maxUsage = 0;
    let mostUsedDay = "월";

    Object.entries(dayUsage).forEach(([day, usage]) => {
      if (usage > maxUsage) {
        maxUsage = usage;
        mostUsedDay = day;
      }
    });

    return { day: mostUsedDay, usage: Math.round(maxUsage * 100) / 100 };
  }

  private static calculateDeviceEfficiency(data: OperationsData[], deviceId: string, userHouseId: string = "H019"): string {
    if (!data || data.length === 0) {
      return "보통";
    }

    // 기기의 energy_efficiency 값 찾기
    const userHouse = data[0]?.houses.find(house => house.houseId === userHouseId);
    if (!userHouse) {
      return "보통";
    }

    const device = userHouse.appliances.find(app => app.deviceId === deviceId);
    if (!device) {
      return "보통";
    }

    const efficiency = device.energy_efficiency;

    // energy_efficiency 값에 따른 등급 분류 (임의 기준)
    if (efficiency >= 4.0) {
      return "높음";
    } else if (efficiency >= 2.0) {
      return "보통";
    } else {
      return "낮음";
    }
  }

  private static calculateDeviceChartData(data: OperationsData[], deviceId: string, userHouseId: string = "H019"): { chartData: { day: string; usage: number }[]; dateRange: string } {
    if (!data || data.length === 0) {
      return { chartData: [], dateRange: "" };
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
      return { chartData: [], dateRange: "" };
    }

    // 월~일 순서로 정렬
    const dayNames = ["월", "화", "수", "목", "금", "토", "일"];
    const chartData: { day: string; usage: number }[] = [];

    // 요일별 데이터 매핑
    const dayUsageMap: { [key: string]: number } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === userHouseId);
      if (house) {
        const device = house.appliances.find(app => app.deviceId === deviceId);
        if (device && device.active_inactive && device.active_inactive.length === 24) {
          // 전력 소비량 기준으로 변경
          const totalActiveHours = device.active_inactive.reduce((sum, isActive) => sum + isActive, 0);
          const dailyPowerUsage = totalActiveHours > 0 ?
            (device.power_consumption * totalActiveHours / 24) : 0;

          const dayOfWeek = new Date(day.timestamp).getDay();
          const dayName = ["일", "월", "화", "수", "목", "금", "토"][dayOfWeek];

          dayUsageMap[dayName] = dailyPowerUsage;
        }
      }
    });

    // 월~일 순서로 차트 데이터 생성
    dayNames.forEach(dayName => {
      chartData.push({
        day: dayName,
        usage: Math.round((dayUsageMap[dayName] || 0) * 100) / 100
      });
    });

    // 날짜 범위 계산
    const startDate = new Date(weekAgo);
    startDate.setDate(weekAgo.getDate() + 1); // 다음날부터
    const endDate = yesterday;

    const formatDate = (date: Date) => {
      const month = date.getMonth() + 1;
      const day = date.getDate();
      return `${month}.${day}`;
    };

    const dateRange = `${formatDate(startDate)} - ${formatDate(endDate)}`;

    return { chartData, dateRange };
  }

  private static getDeviceCategory(deviceName: string): string {
    const name = deviceName.toLowerCase();

    // API에서 받아온 기기 이름으로 매칭
    if (name.includes('tv')) return 'TV';
    if (name.includes('washer')) return '세탁기';
    if (name.includes('dryer')) return '건조기';
    if (name.includes('air conditioner') || name.includes('airconditioner')) return '에어컨';

    // 한글명도 지원 (기존 호환성)
    if (name.includes('세탁기')) return '세탁기';
    if (name.includes('건조기')) return '건조기';
    if (name.includes('에어컨')) return '에어컨';
    if (name.includes('냉장고')) return '냉장고';
    if (name.includes('series')) return 'TV';

    // 기본값 - 브랜드명 제거
    return deviceName.replace(/삼성|LG|Samsung/g, '').trim();
  }
}