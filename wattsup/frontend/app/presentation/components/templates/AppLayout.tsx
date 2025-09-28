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
        navigate("/consumption-pattern");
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
    if (location.pathname === "/consumption-pattern") return "pattern";
    if (location.pathname === "/user-info") return "profile";
    return "home";
  };

  // 홈 페이지 여부 확인
  const isHome = location.pathname === "/";

  return (
    <div
      style={{
        width: "400px",
        height: "810px",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        position: "relative",
        overflowY: "hidden",
        overflowX: "visible",
      }}
    >
      {/* 전체 컨테이너 - 패딩 20px */}
      <div
        style={{
          width: isHome ? "400px" : "360px",
          height: "790px",
          position: "absolute",
          top: "max(20px, env(safe-area-inset-top))",
          left: isHome ? "0px" : "20px",
          display: "flex",
          flexDirection: "column",
          overflow: "visible",
        }}
      >
        <Header
          isHome={isHome}
          notificationCount={getUnreadCount()}
          onNotificationClick={handleNotificationClick}
        />

        {/* 컨텐츠 영역 - W: 360px, H: 640px */}
        <div
          style={{
            width: "100%",
            height: "650px",
            backgroundColor: "#f8f9fa",
            overflowY: "auto",
            overflowX: "visible",
          }}
        >
          <Outlet />
        </div>

        <Footer
          isHome={isHome}
          activeTab={getActiveTab()}
          onTabChange={handleTabChange}
        />
      </div>
    </div>
  );
}
