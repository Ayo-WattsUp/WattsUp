/**
 * 날짜 문자열을 Date 객체로 변환하는 함수
 * @param dateString - 날짜 문자열
 * @returns Date 객체
 */
export function parseDateTime(dateString: string): Date {
  return new Date(dateString);
}

/**
 * 오늘을 제외한 지난 7일간의 날짜 범위를 계산하는 공통 함수
 * @returns { startDate: Date, endDate: Date } - 시작일과 종료일
 */
export function getLast7DaysRange(): { startDate: Date; endDate: Date } {
  const today = new Date();
  const endDate = new Date(today);
  endDate.setDate(today.getDate() - 1); // 어제까지 (오늘 제외)

  const startDate = new Date(today);
  startDate.setDate(today.getDate() - 7); // 7일 전부터 (총 7일간)

  return { startDate, endDate };
}

/**
 * 주어진 데이터 배열에서 지난 7일간의 데이터만 필터링하는 함수
 * @param data - 타임스탬프가 있는 데이터 배열
 * @returns 필터링된 데이터 배열
 */
export function filterLast7DaysData<T extends { timestamp: string }>(
  data: T[]
): T[] {
  const { startDate, endDate } = getLast7DaysRange();

  return data.filter((item) => {
    const itemDate = new Date(item.timestamp);
    return itemDate >= startDate && itemDate <= endDate;
  });
}
