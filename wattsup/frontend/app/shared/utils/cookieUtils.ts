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
export const  getJWTFromCookie = (): string | null => {
  // 현재 설정된 모든 쿠키 출력
  console.log('🍪 현재 설정된 모든 쿠키:', document.cookie);

  // 일반적인 JWT 쿠키 이름들을 시도
  const possibleCookieNames = [
    'WATTSUP_AUTH',
    'jwt',
    'token',
    'access_token',
    'accessToken',
    'auth_token',
    'authToken',
    'Authorization'
  ];

  for (const cookieName of possibleCookieNames) {
    const token = getCookie(cookieName);
    if (token) {
      console.log(`🍪 JWT 토큰을 쿠키에서 발견: ${cookieName}=${token.substring(0, 20)}...`);
      return token;
    }
  }

  console.log('🍪 쿠키에서 JWT 토큰을 찾을 수 없습니다. 시도한 쿠키 이름:', possibleCookieNames);

  // localStorage에서도 토큰 찾기 시도
  const possibleStorageKeys = [
    'jwt_token',
    'WATTSUP_AUTH',
    'jwt',
    'token',
    'access_token',
    'accessToken'
  ];

  for (const key of possibleStorageKeys) {
    const token = localStorage.getItem(key);
    if (token) {
      console.log(`💾 localStorage에서 JWT 토큰 발견: ${key}=${token.substring(0, 20)}...`);
      return token;
    }
  }

  // 혹시 다른 이름으로 설정되었는지 확인
  if (document.cookie.trim()) {
    const allCookies = document.cookie.split(';');
    console.log('🍪 설정된 쿠키 목록:');
    allCookies.forEach(cookie => {
      const [name, value] = cookie.trim().split('=');
      console.log(`  - ${name}: ${value ? value.substring(0, 20) + '...' : 'empty'}`);
    });
  } else {
    console.log('🍪 설정된 쿠키가 없거나 모든 쿠키가 HttpOnly입니다.');
    console.log('💡 HttpOnly 쿠키는 document.cookie로 읽을 수 없지만 HTTP 요청에는 자동으로 포함됩니다.');
  }

  console.log('💾 localStorage에서도 JWT 토큰을 찾을 수 없습니다.');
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