import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useUserStore } from "../../stores/userStore";

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

/**
 * 인증 상태에 따른 라우트 가드 컴포넌트
 * @param requireAuth - 인증이 필요한지 여부 (기본값: true)
 * @param redirectTo - 리다이렉트할 경로 (기본값: "/login")
 */
export const AuthGuard = ({
  children,
  requireAuth = true,
  redirectTo = "/login",
}: AuthGuardProps) => {
  const { isAuthenticated, isLoading, loadUser } = useUserStore();
  const navigate = useNavigate();
  const location = useLocation();

  const attemptedRef = useRef(false);

  useEffect(() => {
    // 사용자 정보 로드는 화면 마운트당 1회만 시도
    if (!isAuthenticated && !isLoading && !attemptedRef.current) {
      attemptedRef.current = true;
      loadUser();
    }
  }, [isAuthenticated, isLoading, loadUser]);

  useEffect(() => {
    // 로딩이 완료된 후 인증 상태에 따른 처리
    if (!isLoading) {
      if (requireAuth && !isAuthenticated) {
        // 인증이 필요한데 로그인되지 않은 경우
        navigate(redirectTo, {
          state: { from: location },
          replace: true,
        });
      } else if (!requireAuth && isAuthenticated) {
        // 인증이 필요하지 않은데 로그인된 경우 (예: 로그인 페이지)
        const from = location.state?.from?.pathname || "/";
        navigate(from, { replace: true });
      }
    }
  }, [isAuthenticated, isLoading, requireAuth, navigate, location, redirectTo]);

  // 로딩 중일 때
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">로딩 중...</div>
      </div>
    );
  }

  // 인증 상태가 요구사항과 맞지 않는 경우
  if (requireAuth && !isAuthenticated) {
    return null; // 리다이렉트 중
  }

  if (!requireAuth && isAuthenticated) {
    return null; // 리다이렉트 중
  }

  return <>{children}</>;
};
