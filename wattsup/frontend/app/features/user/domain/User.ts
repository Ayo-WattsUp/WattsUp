export interface User {
  id: number | null;
  oauthUserId: number | null;
  organizationId: number | null;
  role: UserRole | null;
  name: string;
  email: string;
  phoneNumber: string | null;
  profileImageUrl: string | null;
  address: string | null;
  fcmToken: string | null;
  createdAt: Date;
  updatedAt: Date | null;
  needsAdditionalInfo: boolean;
}

export const UserRole = {
  USER: "user",
  ADMIN: "admin",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface UserState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
