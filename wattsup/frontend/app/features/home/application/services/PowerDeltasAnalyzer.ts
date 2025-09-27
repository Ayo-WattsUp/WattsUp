import type { PowerDeltaData, WeeklyAnalysis } from "../../domain/PowerDeltas";
import { filterLast7DaysData } from "../../../../shared/utils/dateUtils";

export class PowerDeltasAnalyzer {
  static analyzeWeeklyData(
    data: PowerDeltaData[],
    userHouseId: string = "H019"
  ): WeeklyAnalysis {
    if (!data || data.length === 0) {
      throw new Error("분석할 데이터가 없습니다.");
    }

    // 공통 함수를 사용하여 지난 7일간 데이터 필터링 (오늘 제외)
    const weeklyData = filterLast7DaysData(data);

    if (weeklyData.length === 0) {
      throw new Error("분석할 주간 데이터가 없습니다.");
    }

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(
      (house) => house.houseId === userHouseId
    );
    if (!userHouse) {
      throw new Error(
        `houseId ${userHouseId}에 해당하는 집 데이터를 찾을 수 없습니다.`
      );
    }

    console.log(
      `📊 PowerDeltas 분석 시작: houseId=${userHouseId}, 데이터 기간=${weeklyData.length}일`
    );

    return {
      weeklyAverageUsage: this.calculateWeeklyAverageUsage(
        weeklyData,
        userHouseId
      ),
      peakDay: this.findPeakDay(weeklyData, userHouseId),
      primaryUsageHour: this.findPrimaryUsageHour(weeklyData, userHouseId),
      mostUsedDevice: this.findMostUsedDevice(weeklyData, userHouseId),
    };
  }

  // 내 기기 목록에 매칭되는 기기들만 필터링
  private static filterMyDevices(appliances: any[]): any[] {
    const targetCategories = [
      "tv",
      "washer",
      "dryer",
      "air conditioner",
      "airconditioner",
    ];

    return appliances.filter((appliance) => {
      const name = appliance.name?.toLowerCase() || "";
      return targetCategories.some((category) => name.includes(category));
    });
  }

  private static calculateWeeklyAverageUsage(
    weeklyData: PowerDeltaData[],
    houseId: string
  ): number {
    let totalUsage = 0;
    let daysCount = 0;

    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        const dailyTotal = myDevices.reduce((daySum, appliance) => {
          const applianceTotal = appliance.power_delta.reduce(
            (sum: number, usage: number) => sum + Math.abs(usage),
            0
          );
          return daySum + applianceTotal;
        }, 0);
        totalUsage += dailyTotal;
        daysCount++;
      }
    });

    return daysCount > 0 ? Math.round((totalUsage / daysCount) * 100) / 100 : 0;
  }

  private static findPeakDay(
    weeklyData: PowerDeltaData[],
    houseId: string
  ): { date: string; usage: number } {
    let peakDay = { date: "", usage: 0 };

    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        const dailyTotal = myDevices.reduce((daySum, appliance) => {
          const applianceTotal = appliance.power_delta.reduce(
            (sum: number, usage: number) => sum + Math.abs(usage),
            0
          );
          return daySum + applianceTotal;
        }, 0);

        if (dailyTotal > peakDay.usage) {
          peakDay = {
            date: day.timestamp.split("T")[0], // YYYY-MM-DD 형식
            usage: Math.round(dailyTotal * 100) / 100,
          };
        }
      }
    });

    return peakDay;
  }

  private static findPrimaryUsageHour(
    weeklyData: PowerDeltaData[],
    houseId: string
  ): number {
    // 시간별 사용량 집계 (0-23시)
    const hourlyUsage: number[] = new Array(24).fill(0);

    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        myDevices.forEach((appliance) => {
          appliance.power_delta.forEach((usage: number, hour: number) => {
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
    if (name.includes("tv")) return "TV";
    if (name.includes("washer")) return "세탁기";
    if (name.includes("dryer")) return "건조기";
    if (name.includes("air conditioner") || name.includes("airconditioner"))
      return "에어컨";

    // 한글명도 지원 (기존 호환성)
    if (name.includes("세탁기")) return "세탁기";
    if (name.includes("건조기")) return "건조기";
    if (name.includes("에어컨")) return "에어컨";
    if (name.includes("냉장고")) return "냉장고";
    if (name.includes("series")) return "TV";

    // 기본값 - 브랜드명 제거
    return deviceName.replace(/삼성|LG|Samsung/g, "").trim();
  }

  private static findMostUsedDevice(
    weeklyData: PowerDeltaData[],
    houseId: string
  ): { name: string; deviceId: string; totalUsage: number } {
    const deviceUsage: {
      [deviceId: string]: { name: string; totalUsage: number };
    } = {};

    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === houseId);
      if (house) {
        // 내 기기 목록에 매칭되는 기기들만 필터링
        const myDevices = this.filterMyDevices(house.appliances);

        myDevices.forEach((appliance) => {
          const dailyTotal = appliance.power_delta.reduce(
            (sum: number, usage: number) => sum + Math.abs(usage),
            0
          );

          if (deviceUsage[appliance.deviceId]) {
            deviceUsage[appliance.deviceId].totalUsage += dailyTotal;
          } else {
            deviceUsage[appliance.deviceId] = {
              name: appliance.name,
              totalUsage: dailyTotal,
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
          totalUsage: Math.round(device.totalUsage * 100) / 100,
        };
      }
    });

    return mostUsedDevice;
  }

  // 특정 기기의 피크데이 계산 (전력 소비량 기준)
  static findDevicePeakDay(
    data: PowerDeltaData[],
    deviceId: string,
    userHouseId: string = "H019"
  ): { day: string; usage: number } {
    if (!data || data.length === 0) {
      return { day: "월", usage: 0 };
    }

    // 공통 함수를 사용하여 지난 7일간 데이터 필터링 (오늘 제외)
    const weeklyData = filterLast7DaysData(data);

    if (weeklyData.length === 0) {
      return { day: "월", usage: 0 };
    }

    // 지정된 houseId의 집 찾기
    const userHouse = weeklyData[0]?.houses.find(
      (house) => house.houseId === userHouseId
    );
    if (!userHouse) {
      return { day: "월", usage: 0 };
    }

    // 요일별 전력 소비량 집계
    const dayUsage: { [key: string]: number } = {};
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === userHouseId);
      if (house) {
        const device = house.appliances.find(
          (app) => app.deviceId === deviceId
        );
        if (device && device.power_delta && device.power_delta.length === 24) {
          // PowerDeltas 방식: 실제 전력 변화량 합계
          const dailyTotal = device.power_delta.reduce(
            (sum: number, usage: number) => sum + Math.abs(usage),
            0
          );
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
  static generateDeviceChartData(
    data: PowerDeltaData[],
    deviceId: string,
    userHouseId: string = "H019"
  ): { chartData: { day: string; usage: number }[]; dateRange: string } {
    if (!data || data.length === 0) {
      return { chartData: [], dateRange: "" };
    }

    // 직접 7일간 데이터 필터링 (오늘 제외)
    const today = new Date();
    const endDate = new Date(today);
    endDate.setDate(today.getDate() - 1); // 어제까지 (오늘 제외)

    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 7); // 7일 전부터 (총 7일간)

    const weeklyData = data.filter((day) => {
      const dayDate = new Date(day.timestamp);
      return dayDate >= startDate && dayDate <= endDate;
    });

    console.log(`📊 기기별 차트 데이터 필터링:`, {
      originalDataLength: data.length,
      filteredDataLength: weeklyData.length,
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
      deviceId: deviceId,
    });

    if (weeklyData.length === 0) {
      return { chartData: [], dateRange: "" };
    }

    // 날짜순으로 정렬
    weeklyData.sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    // 동적 요일 순서 생성 (실제 데이터의 시작 요일부터)
    const chartData: { day: string; usage: number }[] = [];
    const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

    // 7일간의 모든 요일을 포함하도록 수정
    const dataMap = new Map();

    // 먼저 모든 데이터를 날짜별로 매핑
    weeklyData.forEach((day) => {
      const house = day.houses.find((h) => h.houseId === userHouseId);
      let dailyTotal = 0;

      if (house) {
        const device = house.appliances.find(
          (app) => app.deviceId === deviceId
        );
        if (device && device.power_delta && device.power_delta.length === 24) {
          // PowerDeltas 방식: 실제 전력 변화량 합계
          dailyTotal = device.power_delta.reduce(
            (sum: number, usage: number) => sum + Math.abs(usage),
            0
          );
        }
      }

      const dayOfWeek = new Date(day.timestamp).getDay();
      const dayName = dayNames[dayOfWeek];

      dataMap.set(dayName, Math.round(dailyTotal * 100) / 100);
    });

    // 7일간의 모든 요일을 순서대로 생성 (실제 7일 범위의 시작 요일부터)
    const allDays = ["일", "월", "화", "수", "목", "금", "토"];

    // 실제 7일 범위의 시작 날짜 계산 (오늘 제외 7일 전)
    const actualStartDate = new Date(today);
    actualStartDate.setDate(today.getDate() - 7); // 7일 전
    const startDayIndex = actualStartDate.getDay();

    console.log(`📊 실제 시작 날짜와 요일:`, {
      actualStartDate: actualStartDate.toISOString().split("T")[0],
      startDayIndex: startDayIndex,
      startDayName: allDays[startDayIndex],
    });

    for (let i = 0; i < 7; i++) {
      const dayIndex = (startDayIndex + i) % 7;
      const dayName = allDays[dayIndex];

      chartData.push({
        day: dayName,
        usage: dataMap.get(dayName) || 0,
      });
    }

    console.log(`📊 기기별 차트 데이터 생성 완료:`, {
      chartDataLength: chartData.length,
      chartData: chartData,
    });

    // 날짜 범위 계산
    const rangeStartDate = new Date(weeklyData[0].timestamp);
    const rangeEndDate = new Date(weeklyData[weeklyData.length - 1].timestamp);

    const formatDate = (date: Date) => {
      const month = date.getMonth() + 1;
      const day = date.getDate();
      return `${month}.${day}`;
    };

    const dateRange = `${formatDate(rangeStartDate)} - ${formatDate(rangeEndDate)}`;

    return { chartData, dateRange };
  }
}
