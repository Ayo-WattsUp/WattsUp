import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";


dayjs.extend(customParseFormat);

// 문자열 → Date
export const parseDate = (str: string) => {
  return dayjs(str, "YYYYMMDD").toDate();
};

export const parseDateTime = (str: string) => {
  // ISO 8601 형식 또는 일반적인 날짜 형식 모두 처리
  if (str.includes('T') || str.includes('Z')) {
    return dayjs(str).toDate();
  }
  return dayjs(str, "YYYYMMDDHHmmss").toDate();
};

export const parseTime = (str: string) => {
  return dayjs(str, "HHmmss").toDate();
};

// Date → 문자열
export const formatDate = (date: Date) => {
  return dayjs(date).format("YYYYMMDD");
};

export const formatDateTime = (date: Date) => {
  return dayjs(date).format("YYYYMMDDHHmmss");
};

export const formatTime = (date: Date) => {
  return dayjs(date).format("HHmmss");
};