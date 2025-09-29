import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import WattsupLongLogo from "../../../shared/assets/icons/wattsup-long-logo.svg";

interface HeaderProps {
  isHome?: boolean;
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export default function Header({
  isHome = false,
  notificationCount = 0,
  onNotificationClick,
}: HeaderProps) {
  const navigate = useNavigate();

  const handleLogoClick = () => {
    navigate("/");
  };
  return (
    <div
      style={{
        width: "100%",
        height: "70px",
        position: "relative",
      }}
    >
      {/* 헤더 배경 */}
      <div
        style={{
          position: "absolute",
          top: "-20px",
          left: "0px",
          width: "100%",
          height: "90px",
          backgroundColor: "white",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      />
      {/* 헤더 콘텐츠 */}
      <div
        style={{
          width: "100%",
          height: "100%",
          padding: "20px 16px 10px 16px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          zIndex: 1,
          margin: "0",
        }}
      >
        {/* 좌측 영역 - 로고 */}
        <button
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            cursor: "pointer",
            outline: "none",
            border: "none",
            background: "transparent",
            padding: 0,
          }}
          onClick={handleLogoClick}
        >
          <img
            src={WattsupLongLogo}
            alt="WattsUp Logo"
            style={{
              height: "24px",
              width: "auto",
            }}
          />
        </button>

        {/* 우측 벨 아이콘 - 40x40 영역에 10px 패딩 */}
        <button
          onClick={onNotificationClick}
          style={{
            width: "40px",
            height: "40px",
            padding: "10px",
            backgroundColor: "transparent",
            border: "none",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          <Bell size={22} strokeWidth={1.5} color="#6c757d" />
          {notificationCount > 0 && (
            <span
              style={{
                position: "absolute",
                top: "2px",
                right: "2px",
                backgroundColor: "#ff4444",
                color: "white",
                borderRadius: "10px",
                fontSize: "10px",
                fontWeight: "bold",
                minWidth: "16px",
                height: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 4px",
              }}
            >
              {notificationCount > 99 ? "99+" : notificationCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
