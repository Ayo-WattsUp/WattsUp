import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useUserStore } from "../../stores/userStore";
import { useNotificationStore } from "../../stores/notificationStore";
import Header from "../organisms/Header";
import Footer from "../organisms/Footer";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, loadUser } = useUserStore();
  const { getUnreadCount } = useNotificationStore();

  // 컴포넌트 마운트 시 사용자 정보 로드
  useEffect(() => {
    if (!isAuthenticated) {
      loadUser();
    }
  }, [isAuthenticated, loadUser]);

  const handleNotificationClick = () => {
    navigate("/notifications");
  };

  const handleTabChange = (tab: string) => {
    console.log("Tab changed to:", tab);
    switch (tab) {
      case "home":
        navigate("/");
        break;
      case "pattern":
        navigate("/pattern");
        break;
      case "profile":
        navigate("/user-info");
        break;
      default:
        navigate("/");
    }
  };

  // 현재 경로에 따라 활성 탭 결정
  const getActiveTab = () => {
    if (location.pathname === "/") return "home";
    if (location.pathname === "/pattern") return "pattern";
    if (location.pathname === "/user-info") return "profile";
    return "home";
  };

  // 홈 페이지 여부 확인
  const isHome = location.pathname === "/";

  return (
    <div
      style={{
        width: "100vw",
        minWidth: "320px",
        maxWidth: "100%",
        height: "100vh",
        minHeight: "100vh",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* 전체 컨테이너 */}
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <Header
          isHome={isHome}
          notificationCount={getUnreadCount()}
          onNotificationClick={handleNotificationClick}
        />

        {/* 컨텐츠 영역 - AppLayout 크기에 맞게 반응형 */}
        <div
          style={{
            width: "100%",
            minWidth: "100%",
            flex: 1,
            minHeight: "0", // flex item이 컨테이너보다 작아질 수 있도록
            backgroundColor: "#f8f9fa",
            overflowY: "auto",
            overflowX: "hidden",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              width: "100%",
              minHeight: "100%",
              flex: 1,
            }}
          >
            <Outlet />
          </div>
        </div>

        {/* 푸터 - 자연스러운 하단 배치 */}
        <Footer
          isHome={isHome}
          activeTab={getActiveTab()}
          onTabChange={handleTabChange}
        />
      </div>
    </div>
  );
}
