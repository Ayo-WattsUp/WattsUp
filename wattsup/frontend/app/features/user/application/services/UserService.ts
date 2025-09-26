import { parseDateTime } from "../../../../shared/utils/dateUtils";
import { UserRole, type User } from "../../domain/User";
import { userApi } from "../../infrastructure/api/userApi";
import { UserMapper } from "../mappers/UserMapper";

export class UserService {
  // 싱글톤 인스턴스
  private static instance: UserService | null = null;

  // 싱글톤 인스턴스 반환
  public static getInstance(): UserService {
    if (!UserService.instance) {
      UserService.instance = new UserService();
    }
    return UserService.instance;
  }

  // 생성자를 private으로 만들어 외부에서 new로 생성 불가
  private constructor() {}

  // 로그아웃
  async logout(): Promise<void> {
    try {
      await userApi.logout();
    } catch (error) {
      console.error("로그아웃 중 오류:", error);
    }
  }

  async deleteUser(userId: string): Promise<void> {
    try {
      await userApi.deleteUser(userId);
    } catch {
      throw new Error("Failed to delete user");
    }
  }

  /**
   * SmartThings OAuth2 로그인 시작
   * @returns SmartThings 로그인 페이지 URL
   */
  async startSmartThingsLogin(): Promise<string> {
    try {
      const response = await userApi.startSmartThingsLogin();
      return response.data.redirectUrl;
    } catch (error) {
      console.error("SmartThings 로그인 시작 실패:", error);
      throw new Error("SmartThings 로그인을 시작할 수 없습니다.");
    }
  }

  /**
   * SmartThings OAuth2 콜백 처리
   * @param code ST 인증 서버가 발급한 Authorization Code
   * @param state 요청 시 전달된 state 값 (optional)
   * @returns 콜백 처리 결과
   */
  async handleSmartThingsCallback(
    code: string,
    state?: string
  ): Promise<{ success: boolean; authorizationCode: string; state?: string }> {
    try {
      const response = await userApi.handleSmartThingsCallback(code, state);
      return {
        success: response.success,
        authorizationCode: response.data.authorizationCode,
        state: response.data.state,
      };
    } catch (error) {
      console.error("SmartThings 콜백 처리 실패:", error);
      throw new Error("SmartThings 콜백 처리를 완료할 수 없습니다.");
    }
  }

  /**
   * 연결 코드로 로그인
   */
  async connectionLogin(connectionCode: string): Promise<boolean> {
    try {
      const response = await userApi.connectionLogin(connectionCode);
      return response.success && response.data.cookieSet;
    } catch (error) {
      console.error("연결 로그인 실패:", error);
      return false;
    }
  }

  /**
   * 현재 사용자 정보 조회
   */
  async getCurrentUser(): Promise<User> {
    try {
      console.log("🔍 사용자 정보 조회 시작...");
      
      // 로컬 개발 환경에서 Mock 데이터 사용 (임시)
      if (import.meta.env.DEV) {
        console.log("💻 개발 환경: Mock 데이터 사용");
        const mockUser: User = {
          id: 1,
          oauthUserId: null,
          organizationId: null,
          role: null,
          name: '테스트 사용자',
          email: 'test@example.com',
          phoneNumber: null,
          profileImageUrl: null,
          address: null,
          fcmToken: null,
          createdAt: new Date(),
          updatedAt: null,
          needsAdditionalInfo: false,
        };
        console.log("✅ Mock 사용자 데이터:", mockUser);
        return mockUser;
      }
      
      const response = await userApi.getCurrentUser();
      console.log("✅ 사용자 정보 조회 성공:", response);
      console.log("📋 응답 구조 상세 분석:", {
        responseType: typeof response,
        responseKeys: Object.keys(response),
        hasData: !!response.data,
        hasResult: !!response.result,
        dataType: typeof response.data,
        resultType: typeof response.result,
        dataKeys: response.data ? Object.keys(response.data) : 'undefined',
        resultKeys: response.result ? Object.keys(response.result) : 'undefined',
        fullResponse: JSON.stringify(response, null, 2)
      });

      // 다양한 응답 구조 처리
      let userData;
      
      if (response.data) {
        console.log("📋 response.data 사용:", response.data);
        userData = response.data;
      } else if (response.result) {
        console.log("�� response.result 사용:", response.result);
        userData = response.result;
      } else {
        console.error("❌ 응답 구조 오류: data와 result가 모두 없습니다");
        console.error("❌ 전체 응답:", response);
        throw new Error("Invalid API response: missing data and result");
      }

      console.log("�� 최종 사용자 데이터:", userData);

      // 안전한 사용자 객체 생성
      const user: User = {
        id: userData.id || userData.userId || 0,
        oauthUserId: userData.oauthUserId || null,
        organizationId: userData.organizationId || null,
        role: userData.role ? UserMapper.userRoleToEntity(userData.role) : null,
        name: userData.name || userData.nickname || '',
        email: userData.email || '',
        phoneNumber: userData.phoneNumber || null,
        profileImageUrl: userData.profileImageUrl || userData.profileImgUrl || null,
        address: userData.address || null,
        fcmToken: userData.fcmToken || null,
        createdAt: userData.createdAt ? parseDateTime(userData.createdAt) : new Date(),
        updatedAt: userData.updatedAt ? parseDateTime(userData.updatedAt) : null,
        needsAdditionalInfo: userData.needsAdditionalInfo || false,
      };

      console.log("✅ 사용자 객체 생성 완료:", user);
      return user;
    } catch (error) {
      console.error("❌ 사용자 정보 조회 실패:", error);
      console.error("❌ 에러 상세:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        response:
          error instanceof Error && "response" in error
            ? (error as any).response
            : undefined,
      });
      throw new Error(
        `Failed to get current user: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  // 초기 정보 등록
  async setUserInfo(userData: {
    name: string;
    phoneNumber: string;
    organizationId: number;
    role: string;
    profileImageUrl: string;
    address: string;
  }): Promise<User> {
    try {
      const response = await userApi.setUserInfo(userData);
      return {
        ...response.result,
        role: response.result.role
          ? UserMapper.userRoleToEntity(response.result.role)
          : null,
        createdAt: parseDateTime(response.result.createdAt),
        updatedAt: response.result.updatedAt
          ? parseDateTime(response.result.updatedAt)
          : null,
      };
    } catch {
      throw new Error("초기 정보 등록에 실패했습니다.");
    }
  }

  /**
   * 토큰 갱신
   *
   * 갱신 실패 시 다시 로그인해야 함
   */
  async refreshToken(): Promise<boolean> {
    try {
      return await userApi.refreshToken();
    } catch (error) {
      // 토큰 갱신 실패 시 로그아웃 처리
      console.error(error);
      return false;
    }
  }

  // 기관코드 검증
  async verifyOrganizationCode(userInputCode: string): Promise<{
    success: boolean;
    data: { isValid: boolean };
  }> {
    try {
      return await userApi.verifyOrganizationCode({ userInputCode });
    } catch {
      throw new Error("기관코드 검증에 실패했습니다.");
    }
  }

  /**
   * 사용자 목록 조회 (관리자 전용)
   */
  async getUsers(role?: UserRole): Promise<User[]> {
    try {
      const params = role ? { role } : {};
      const response = await userApi.getUsers(params);

      // TODO: needsAdditionalInfo가 true인 사용자는 아직 최종 가입이 완료되지 않아 없는 것처럼 간주
      response.data.filter((user) => !user.needsAdditionalInfo);

      return response.data.map((data) => {
        return {
          ...data,
          createdAt: parseDateTime(data.createdAt),
          updatedAt: data.updatedAt ? parseDateTime(data.updatedAt) : null,
          role: data.role ? UserMapper.userRoleToEntity(data.role) : null,
        };
      });
    } catch {
      // API가 없는 경우 목업 데이터 반환
      console.warn("Users API not available, using mock data");

      const mockUsers: Array<{
        id: string;
        name: string;
        email: string;
        role: string;
        created_at: string;
        updated_at: string;
      }> = [
        {
          id: "user-1",
          name: "김사용자",
          email: "user1@example.com",
          role: "user",
          created_at: new Date("2024-01-01").toISOString(),
          updated_at: new Date("2024-01-20").toISOString(),
        },
        {
          id: "admin-1",
          name: "박관리자",
          email: "admin1@example.com",
          role: "admin",
          created_at: new Date("2024-01-01").toISOString(),
          updated_at: new Date("2024-01-19").toISOString(),
        },
      ];

      const filteredUsers = role
        ? mockUsers.filter((user) => user.role === role)
        : mockUsers;

      return filteredUsers.map((user) => {
        return {
          id: parseInt(user.id.replace(/\D/g, "")) || 0,
          oauthUserId: 0,
          organizationId: null,
          role: UserMapper.userRoleToEntity(user.role),
          name: user.name,
          email: user.email,
          phoneNumber: null,
          profileImageUrl: null,
          address: null,
          fcmToken: null,
          createdAt: parseDateTime(user.created_at),
          updatedAt: user.updated_at ? parseDateTime(user.updated_at) : null,
          needsAdditionalInfo: false,
        };
      });
    }
  }
}
