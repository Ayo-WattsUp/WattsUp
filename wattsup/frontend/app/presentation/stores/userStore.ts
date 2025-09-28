import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserService } from "../../features/user/application/services/UserService";
import type { User, UserState } from "../../features/user/domain/User";

interface UserStore extends UserState {
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  removeUser: () => void;
  setLoading: (loading: boolean) => void;
  loadUser: () => Promise<void>;
  // 온보딩 중 임시로 저장할 값들 (필요시)
  setOnboardingOrganizationId: (organizationId: number) => void;
  setOnboardingOrganizationName: (organizationName: string) => void;
  setOnboardingRoleDto: (role: "EMPLOYEE" | "GUARDIAN" | "ADMIN") => void;
  onboarding?: {
    organizationId?: number;
    organizationName?: string;
    role?: "EMPLOYEE" | "GUARDIAN" | "ADMIN";
  };
}

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,

      loadUser: async () => {
        try {
          console.log("🔄 사용자 정보 로드 시작...");
          set({ isLoading: true });
          const userService = UserService.getInstance();
          const user = await userService.getCurrentUser();

          console.log("✅ 사용자 정보 로드 성공:", user);

          // 추가정보 입력이 안 됐으면 아직 사용자 계정 생성이 완료되지 않은 것이므로
          // 사용자 정보를 받지 않은 것으로 간주
          if (user.needsAdditionalInfo) {
            console.log("⚠️ 사용자 추가 정보 입력 필요");
            return;
          }

          set({ user, isAuthenticated: true });
          console.log("🎉 사용자 인증 상태 설정 완료");
        } catch (error) {
          console.error("❌ 사용자 정보 로드 실패:", error);
          console.error("❌ 에러 상세:", {
            message: error instanceof Error ? error.message : "Unknown error",
            stack: error instanceof Error ? error.stack : undefined,
          });
          get().removeUser();
        } finally {
          set({ isLoading: false });
        }
      },

      setUser: (user: User) => {
        set({ user, isAuthenticated: true });
      },

      removeUser: () => {
        set({ user: null, isAuthenticated: false });
      },

      logout: async () => {
        // 확인 모달
        const shouldLogout = window.confirm("로그아웃하시겠습니까?");
        if (!shouldLogout) return;

        // 즉시 상태 초기화 → 가드가 /login으로 리다이렉트
        set({ user: null, isAuthenticated: false, isLoading: false });

        // 즉시 로그인 페이지로 이동 (히스토리 대체)
        try {
          window.history.replaceState(null, "", "/login");
        } catch (e) {
          try {
            window.location.replace("/login");
          } catch {}
        }

        // 백그라운드에서 서버 로그아웃 및 클라이언트 정리
        try {
          const userService = UserService.getInstance();
          await userService.logout();
        } catch (error) {
          console.warn("Logout cleanup failed:", error);
        }
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setOnboardingOrganizationId: (organizationId: number) => {
        set((prev) => ({
          onboarding: { ...(prev.onboarding || {}), organizationId },
        }));
      },
      setOnboardingOrganizationName: (organizationName: string) => {
        set((prev) => ({
          onboarding: { ...(prev.onboarding || {}), organizationName },
        }));
      },
      setOnboardingRoleDto: (role: "EMPLOYEE" | "GUARDIAN" | "ADMIN") => {
        set((prev) => ({ onboarding: { ...(prev.onboarding || {}), role } }));
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        onboarding: state.onboarding,
      }),
    }
  )
);
