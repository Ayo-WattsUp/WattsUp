import type { PowerDeltaData, WeeklyAnalysis } from "../../domain/PowerDeltas";

export class PowerDeltasAnalyzer {
  static analyzeWeeklyData(data: PowerDeltaData[], userHouseId: string = "H019"): WeeklyAnalysis {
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

    console.log(`📊 PowerDeltas 분석 시작: houseId=${userHouseId}, 데이터 기간=${weeklyData.length}일`);

    return {
      weeklyAverageUsage: this.calculateWeeklyAverageUsage(weeklyData, userHouseId),
      peakDay: this.findPeakDay(weeklyData, userHouseId),
      primaryUsageHour: this.findPrimaryUsageHour(weeklyData, userHouseId),
      mostUsedDevice: this.findMostUsedDevice(weeklyData, userHouseId),
    };
  }

  // 내 기기 목록에 매칭되는 기기들만 필터링
  private static filterMyDevices(appliances: any[]): any[] {
    const targetCategories = ['tv', 'washer', 'dryer', 'air conditioner', 'airconditioner'];

    return appliances.filter(appliance => {
      const name = appliance.name?.toLowerCase() || '';
      return targetCategories.some(category => name.includes(category));
    });
  }

  private static calculateWeeklyAverageUsage(weeklyData: PowerDeltaData[], houseId: string): number {
    let totalUsage = 0;
    let daysCount = 0;

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        const dailyTotal = myDevices.reduce((daySum, appliance) => {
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
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        const dailyTotal = myDevices.reduce((daySum, appliance) => {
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
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        myDevices.forEach(appliance => {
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

  private static findMostUsedDevice(weeklyData: PowerDeltaData[], houseId: string): { name: string; deviceId: string; totalUsage: number } {
    const deviceUsage: { [deviceId: string]: { name: string; totalUsage: number } } = {};

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        myDevices.forEach(appliance => {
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

  // 특정 기기의 피크데이 계산 (전력 소비량 기준)
  static findDevicePeakDay(data: PowerDeltaData[], deviceId: string, userHouseId: string = "H019"): { day: string; usage: number } {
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

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(house => house.houseId === userHouseId);
    if (!userHouse) {
      return { day: "월", usage: 0 };
    }

    // 요일별 전력 소비량 집계
    const dayUsage: { [key: string]: number } = {};
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

    weeklyData.forEach(day => {
      const house = day.houses.find(h => h.houseId === userHouseId);
      if (house) {
        const device = house.appliances.find(app => app.deviceId === deviceId);
        if (device && device.power_delta && device.power_delta.length === 24) {
          // PowerDeltas 방식: 실제 전력 변화량 합계
          const dailyTotal = device.power_delta.reduce((sum, usage) => sum + Math.abs(usage), 0);
          const dayOfWeek = new Date(day.timestamp).getDay();
          const dayName = dayNames[dayOfWeek];

          if (!dayUsage[dayName]) {
            dayUsage[dayName] = 0;
          }
          dayUsage[dayName] += dailyTotal;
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

  // 특정 기기의 주간 차트 데이터 생성 (전력 소비량 기준)
  static generateDeviceChartData(data: PowerDeltaData[], deviceId: string, userHouseId: string = "H019"): { chartData: { day: string; usage: number }[]; dateRange: string } {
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
        if (device && device.power_delta && device.power_delta.length === 24) {
          // PowerDeltas 방식: 실제 전력 변화량 합계
          const dailyTotal = device.power_delta.reduce((sum, usage) => sum + Math.abs(usage), 0);
          const dayOfWeek = new Date(day.timestamp).getDay();
          const dayName = ["일", "월", "화", "수", "목", "금", "토"][dayOfWeek];

          dayUsageMap[dayName] = dailyTotal;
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
}