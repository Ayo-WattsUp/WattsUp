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
        navigate("/device");
        break;
      case "pattern":
        navigate("/pattern");
        break;
      case "profile":
        navigate("/profile");
        break;
      default:
        navigate("/");
    }
  };

  // 현재 경로에 따라 활성 탭 결정
  const getActiveTab = () => {
    if (location.pathname === "/") return "home";
    if (location.pathname === "/device") return "device";
    if (location.pathname === "/pattern") return "pattern";
    if (location.pathname === "/profile") return "profile";
    return "home";
  };

  return (
    <div
      style={{
        padding: "16px",
        paddingTop: "80px", // Header 높이만큼 상단 여백 추가
        paddingBottom: "100px", // Footer 높이만큼 하단 여백 추가
        maxWidth: "100vw",
        minHeight: "100vh",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <Header
        notificationCount={5}
        onNotificationClick={handleNotificationClick}
      />

      <Outlet />

      <Footer activeTab={getActiveTab()} onTabChange={handleTabChange} />
    </div>
  );
}
