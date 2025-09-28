interface PatternCacheData {
  // 전체 패턴 분석 데이터 (기간별 탭)
  overallPattern: {
    weeklyAverageHours: number;
    mostUsedDay: { day: string; usage: number };
    mostUsedDevice: { deviceName: string; usage: number };
  };
  // 기기별 패턴 분석 데이터 (기기별 탭)
  devicePatterns: {
    [deviceCategory: string]: {
      weeklyAverageHours: number;
      mostUsedDay: { day: string; usage: number };
      efficiency: string;
      peakTime: string;
      chartData: { day: string; usage: number }[];
      dateRange: string;
    };
  };
  // 캐시 생성 날짜 (YYYY-MM-DD 형식)
  cacheDate: string;
  // 기준 날짜 (계산에 사용된 baseDate)
  baseDate: string;
}

class PatternCacheManager {
  private static readonly CACHE_KEY = 'wattsup_pattern_cache';

  /**
   * 현재 날짜를 YYYY-MM-DD 형식으로 반환 (한국 시간)
   */
  private static getCurrentDate(): string {
    const today = new Date();
    const koreaToday = new Date(today.toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
    const year = koreaToday.getFullYear();
    const month = String(koreaToday.getMonth() + 1).padStart(2, '0');
    const day = String(koreaToday.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * 어제 날짜를 YYYY-MM-DD 형식으로 반환 (한국 시간)
   */
  private static getYesterday(): string {
    const today = new Date();
    const koreaToday = new Date(today.toLocaleString("en-US", { timeZone: "Asia/Seoul" }));
    const yesterday = new Date(koreaToday);
    yesterday.setDate(koreaToday.getDate() - 1);
    const year = yesterday.getFullYear();
    const month = String(yesterday.getMonth() + 1).padStart(2, '0');
    const day = String(yesterday.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * 캐시된 데이터가 유효한지 확인
   */
  private static isCacheValid(cachedData: PatternCacheData | null): boolean {
    if (!cachedData) return false;
    const currentDate = this.getCurrentDate();
    const currentBaseDate = this.getYesterday();
    return cachedData.cacheDate === currentDate && cachedData.baseDate === currentBaseDate;
  }

  /**
   * 전체 캐시 데이터 조회
   */
  static getCachedPattern(): PatternCacheData | null {
    try {
      const cached = localStorage.getItem(this.CACHE_KEY);
      if (!cached) return null;
      const cachedData: PatternCacheData = JSON.parse(cached);
      return this.isCacheValid(cachedData) ? cachedData : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * 기간별 패턴 데이터가 캐시에 있는지 확인
   */
  static hasOverallPatternCache(): boolean {
    const cachedData = this.getCachedPattern();
    return cachedData !== null && cachedData.overallPattern !== undefined;
  }

  /**
   * 기간별 패턴 데이터 조회
   */
  static getCachedOverallPattern(): PatternCacheData['overallPattern'] | null {
    const cachedData = this.getCachedPattern();
    return cachedData?.overallPattern || null;
  }

  /**
   * 특정 기기의 패턴 데이터가 캐시에 있는지 확인
   */
  static hasDevicePatternCache(deviceCategory: string): boolean {
    const cachedData = this.getCachedPattern();
    return cachedData !== null && cachedData.devicePatterns?.[deviceCategory] !== undefined;
  }

  /**
   * 특정 기기의 패턴 데이터 조회
   */
  static getCachedDevicePattern(deviceCategory: string): PatternCacheData['devicePatterns'][string] | null {
    const cachedData = this.getCachedPattern();
    return cachedData?.devicePatterns?.[deviceCategory] || null;
  }

  /**
   * 기간별 패턴 데이터 저장
   */
  static saveOverallPattern(overallPattern: PatternCacheData['overallPattern']): void {
    try {
      let cachedData = this.getCachedPattern();
      if (!cachedData) {
        cachedData = {
          overallPattern,
          devicePatterns: {},
          cacheDate: this.getCurrentDate(),
          baseDate: this.getYesterday()
        };
      } else {
        cachedData.overallPattern = overallPattern;
        cachedData.cacheDate = this.getCurrentDate();
        cachedData.baseDate = this.getYesterday();
      }
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(cachedData));
    } catch (error) {
      console.error('기간별 패턴 캐시 저장 실패:', error);
    }
  }

  /**
   * 기기별 패턴 데이터 저장
   */
  static saveDevicePattern(
    deviceCategory: string,
    devicePattern: PatternCacheData['devicePatterns'][string]
  ): void {
    try {
      let cachedData = this.getCachedPattern();
      if (!cachedData) {
        cachedData = {
          overallPattern: {
            weeklyAverageHours: 0,
            mostUsedDay: { day: '', usage: 0 },
            mostUsedDevice: { deviceName: '', usage: 0 }
          },
          devicePatterns: {},
          cacheDate: this.getCurrentDate(),
          baseDate: this.getYesterday()
        };
      }
      if (!cachedData.devicePatterns) {
        cachedData.devicePatterns = {};
      }
      cachedData.devicePatterns[deviceCategory] = devicePattern;
      cachedData.cacheDate = this.getCurrentDate();
      cachedData.baseDate = this.getYesterday();
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(cachedData));
    } catch (error) {
      console.error('기기별 패턴 캐시 저장 실패:', error);
    }
  }
}

export default PatternCacheManager;
export type { PatternCacheData };