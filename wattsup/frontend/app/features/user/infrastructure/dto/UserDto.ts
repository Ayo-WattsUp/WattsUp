// API 응답용 User DTO
export interface UserResponseDto {
  id: number | null;
  oauthUserId: number;
  organizationId: number | null;
  role: string | null;
  name: string;
  email: string;
  phoneNumber: string | null;
  profileImageUrl: string | null;
  address: string | null;
  fcmToken: string | null;
  createdAt: string;
  updatedAt: string | null;
  needsAdditionalInfo: boolean;
}

// 실제 API 응답 DTO
export interface ApiUserResponseDto {
  userId: number;
  locationId?: string;
  email?: string;
  nickname: string;
  profileImgUrl?: string; // 프로필 이미지 URL (실제 API 필드명)
  householdMembers?: number;
  connectionCode: string; // 연결 코드 (하우스 코드로 사용)
  createdAt: string;
  updatedAt: string;
}

// 프로필 정보 응답 DTO (UI에서 사용)
export interface ProfileResponseDto {
  id: number;
  houseName: string;
  houseCode: string;
  email: string;
  profileImageUrl: string;
  householdMembers: number;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

// 사용자 초기 정보 등록 DTO
export interface SetUserInfoRequestDto {
  name: string;
  phoneNumber: string;
  organizationId: number;
  role: string;
  profileImageUrl: string;
  address: string;
}

// 사용자 업데이트 요청 DTO
export interface UpdateUserRequestDto {
  name?: string;
  email?: string;
  phoneNumber?: string;
  department?: string;
  profileImageUrl?: string;
}

// 프로필 업데이트 요청 DTO
export interface UpdateProfileRequestDto {
  nickname?: string;
  profileImgUrl?: string;
  email?: string;
  householdMembers?: number;
}

// SmartThings OAuth2 로그인 응답 DTO
export interface SmartThingsOAuthResponseDto {
  success: boolean;
  data: {
    redirectUrl: string;
  };
}

// SmartThings OAuth2 콜백 응답 DTO
export interface SmartThingsOAuthCallbackResponseDto {
  success: boolean;
  data: {
    authorizationCode: string;
    state?: string;
  };
}

// 액세스 토큰 발급 요청 DTO
export interface AccessTokenRequestDto {
  authorizationCode: string;
  redirectUri?: string;
  codeVerifier?: string;
}

// 액세스 토큰 발급 응답 DTO
export interface AccessTokenResponseDto {
  success: boolean;
  data: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    tokenType: string;
  };
}
