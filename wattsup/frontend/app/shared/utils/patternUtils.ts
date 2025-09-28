// 패턴 화면에서 공통으로 사용하는 유틸 함수 모음

export const getMonthlyDays = (): number => {
  const today = new Date();
  const koreaToday = new Date(
    today.toLocaleString("en-US", { timeZone: "Asia/Seoul" })
  );
  const firstDayOfMonth = new Date(
    koreaToday.getFullYear(),
    koreaToday.getMonth(),
    1
  );

  const diffTime = koreaToday.getTime() - firstDayOfMonth.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(diffDays, 1);
};

export const getBackgroundImage = (hour: number): string => {
  if (hour >= 4 && hour <= 11) {
    return "morning.png";
  } else if (hour >= 12 && hour <= 17) {
    return "afternoon.png";
  } else if (hour >= 18 && hour <= 21) {
    return "evening.png";
  }
  return "night.png";
};

export const formatHourToAmPmDetailed = (hour: number): string => {
  if (hour === 0) return "오전 12시";
  if (hour < 12) return `오전 ${hour}시`;
  if (hour === 12) return "오후 12시";
  return `오후 ${hour - 12}시`;
};

export const formatDateToDayOfWeek = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    const days = ["일", "월", "화", "수", "목", "금", "토"];
    return days[date.getDay()];
  } catch {
    return "월";
  }
};
