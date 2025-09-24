import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Header from "../organisms/Header";
import Footer from "../organisms/Footer";

export default function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleNotificationClick = () => {
    console.log("Notification clicked");
    // 알림 페이지로 이동하거나 알림 목록을 표시하는 로직
  };

  const handleTabChange = (tab: string) => {
    console.log("Tab changed to:", tab);
    switch (tab) {
      case "home":
        navigate("/");
        break;
      case "device":
        navigate("/appliances");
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
    if (location.pathname === "/appliances") return "device";
    if (location.pathname === "/consumption-pattern") return "pattern";
    if (location.pathname === "/user-info") return "profile";
    return "home";
  };

  // 홈 페이지 여부 확인
  const isHome = location.pathname === "/";

  return (
    <div
      style={{
        width: "360px",
        height: "740px",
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
          width: isHome ? "360px" : "320px",
          height: "700px",
          position: "absolute",
          top: "20px",
          left: isHome ? "0px" : "20px",
          display: "flex",
          flexDirection: "column",
          overflow: "visible",
        }}
      >
        <Header
          isHome={isHome}
          notificationCount={5}
          onNotificationClick={handleNotificationClick}
        />

        {/* 컨텐츠 영역 - W: 320px, H: 580px */}
        <div
          style={{
            width: "100%",
            height: "580px",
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
