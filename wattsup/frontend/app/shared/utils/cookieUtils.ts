/**
 * 쿠키 관련 유틸리티 함수들
 */

/**
 * 쿠키에서 특정 값을 읽어오는 함수
 */
export const getCookie = (name: string): string | null => {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    const cookieValue = parts.pop()?.split(';').shift();
    return cookieValue || null;
  }
  return null;
};

/**
 * JWT 토큰을 쿠키에서 읽어오는 함수
 */
export const getJWTFromCookie = (): string | null => {
  // 일반적인 JWT 쿠키 이름들을 시도
  const possibleCookieNames = [
    'jwt',
    'token',
    'access_token',
    'accessToken',
    'auth_token',
    'authToken'
  ];

  for (const cookieName of possibleCookieNames) {
    const token = getCookie(cookieName);
    if (token) {
      console.log(`🍪 JWT 토큰을 쿠키에서 발견: ${cookieName}`);
      return token;
    }
  }

  console.log('🍪 쿠키에서 JWT 토큰을 찾을 수 없습니다');
  return null;
};

/**
 * 쿠키 설정 함수
 */
export const setCookie = (name: string, value: string, days?: number): void => {
  let expires = '';
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    expires = `; expires=${date.toUTCString()}`;
  }
  document.cookie = `${name}=${value || ''}${expires}; path=/`;
};

/**
 * 쿠키 삭제 함수
 */
export const deleteCookie = (name: string): void => {
  document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;`;
};