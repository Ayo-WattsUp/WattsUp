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

  return (
    <div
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
