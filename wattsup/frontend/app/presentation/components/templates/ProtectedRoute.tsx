import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useUserStore } from "../../stores/userStore";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * 로그인된 사용자만 접근할 수 있는 라우트를 보호하는 컴포넌트
 * 로그인되지 않은 사용자는 /login으로 리다이렉트됩니다.
 */
export const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading, loadUser } = useUserStore();
  const location = useLocation();
  const [retryCount, setRetryCount] = useState(0);
  const [hasTriedLoad, setHasTriedLoad] = useState(false);

  useEffect(() => {
    // 사용자 정보가 없으면 로드 시도 (최대 3번까지)
    if (!isAuthenticated && !isLoading && !hasTriedLoad && retryCount < 3) {
      console.log(`🔄 사용자 정보 로드 시도 (${retryCount + 1}/3)...`);
      setHasTriedLoad(true);
      
      loadUser().catch((error) => {
        console.warn(`⚠️ 사용자 정보 로드 실패 (${retryCount + 1}/3):`, error);
        setRetryCount(prev => prev + 1);
        setHasTriedLoad(false);
      });
    }
  }, [isAuthenticated, isLoading, loadUser, hasTriedLoad, retryCount]);

  // 로딩 중일 때는 로딩 표시
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">로딩 중...</div>
      </div>
    );
  }

  // 인증되지 않은 사용자는 로그인 페이지로 리다이렉트
  if (!isAuthenticated) {
    console.log(" 인증되지 않은 사용자, 로그인 페이지로 리다이렉트");
    // 현재 경로를 state로 전달하여 로그인 후 원래 페이지로 돌아갈 수 있도록 함
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 인증된 사용자는 자식 컴포넌트 렌더링
  return <>{children}</>;
};
