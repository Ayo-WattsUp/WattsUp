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
      >
        <Bell size={40} strokeWidth={1.5} color="#6c757d" />
      </button>
    </div>
  );
}
