import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserRole, type User } from "../../domain/User";
import { UserService } from "../services/UserService";
import { useState, useEffect } from "react";
import { userApi } from "../../infrastructure/api/userApi";
import type {
  ProfileResponseDto,
  UpdateProfileRequestDto,
} from "../../infrastructure/dto/UserDto";

const userService = UserService.getInstance();

/**
 * SmartThings OAuth2 로그인 뮤테이션 훅
 */
export const useSmartThingsLogin = () => {
  return useMutation({
    mutationFn: () => userService.startSmartThingsLogin(),
    onSuccess: (redirectUrl: string) => {
      // SmartThings 로그인 페이지로 리다이렉트
      window.location.href = redirectUrl;
    },
    onError: (error) => {
      console.error("SmartThings 로그인 실패:", error);
    },
  });
};

/**
 * SmartThings OAuth2 콜백 처리 뮤테이션 훅
 */
export const useSmartThingsCallback = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ code, state }: { code: string; state?: string }) =>
      userService.handleSmartThingsCallback(code, state),
    onSuccess: (result) => {
      // 콜백 처리 성공 시 사용자 정보 갱신
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
      console.log("SmartThings 콜백 처리 완료:", result);
    },
    onError: (error) => {
      console.error("SmartThings 콜백 처리 실패:", error);
    },
  });
};

/**
 * 사용자 목록 조회 훅 (관리자 전용)
 */
export const useUsers = (role?: UserRole) => {
  return useQuery({
    queryKey: ["users", role],
    queryFn: () => userService.getUsers(role),
    staleTime: 5 * 60 * 1000, // 5분
    gcTime: 10 * 60 * 1000, // 10분
  });
};

/**
 * 현재 사용자 정보 조회 훅
 */
export const useCurrentUser = () => {
  return useQuery({
    queryKey: ["currentUser"],
    queryFn: () => userService.getCurrentUser(),
    staleTime: 10 * 60 * 1000, // 10분
    retry: false, // 인증 실패 시 재시도하지 않음
  });
};

/**
 * 사용자 삭제 뮤테이션 훅 (관리자 전용)
 */
export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => userService.deleteUser(userId),
    onSuccess: () => {
      // 사용자 목록 쿼리 무효화
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
};

/**
 * 로그아웃 뮤테이션 훅
 */
export const useLogout = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => userService.logout(),
    onSuccess: () => {
      // 로그아웃 시 모든 쿼리 캐시 클리어
      queryClient.clear();
    },
  });
};

export const useVerifyOrganizationCodeMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userInputCode: string) =>
      userService.verifyOrganizationCode(userInputCode),
    onSuccess: () => {
      // 인증 관련 캐시 무효화 (필요시 확장)
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
};

export const useSetUserInfoMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      phoneNumber: string;
      organizationId: number;
      role: "EMPLOYEE" | "GUARDIAN" | "ADMIN";
      profileImageUrl: string;
      address: string;
    }) => userService.setUserInfo(payload),
    onSuccess: (user: User) => {
      // 사용자 캐시 갱신
      queryClient.setQueryData(["currentUser"], user);
    },
  });
};

interface UseCurrentProfileResult {
  data: { success: boolean; data: ProfileResponseDto } | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * 현재 사용자 프로필 정보 조회 훅
 */
export const useCurrentProfile = (): UseCurrentProfileResult => {
  const [data, setData] = useState<{
    success: boolean;
    data: ProfileResponseDto;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const result = await userApi.getCurrentProfile();
        setData(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "프로필을 불러오는데 실패했습니다"
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, []);

  return { data, isLoading, error };
};

/**
 * 프로필 업데이트 뮤테이션 훅
 */
export const useUpdateProfile = () => {
  return useMutation({
    mutationFn: (profileData: UpdateProfileRequestDto) =>
      userApi.updateProfile(profileData),
    onSuccess: () => {
      // 성공 시 처리 (예: 토스트 메시지)
      console.log("프로필 업데이트 성공");
    },
    onError: (error) => {
      // 실패 시 처리
      console.error("프로필 업데이트 실패:", error);
    },
  });
};
