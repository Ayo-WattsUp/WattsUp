import { Bell } from "lucide-react";
import HeaderLeft from "../molecules/HeaderLeft";

interface HeaderProps {
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export default function Header({
  notificationCount = 0,
  onNotificationClick,
}: HeaderProps) {
  return (
    <div className="header-layout">
      {/* 좌측 영역 */}
      <HeaderLeft />

      {/* 우측 벨 아이콘 */}
      <button
        onClick={onNotificationClick}
        className="icon-button"
        style={{ position: "relative" }}
      >
        <Bell size={40} strokeWidth={1.5} color="#6c757d" />
        {notificationCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-2px",
              right: "-2px",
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
  );
}
