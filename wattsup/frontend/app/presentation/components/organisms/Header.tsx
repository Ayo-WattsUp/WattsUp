import { Bell, CircleUserRound, ChevronDown } from "lucide-react";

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
          left: isHome ? "0px" : "-20px",
          width: "400px",
          height: "90px",
          backgroundColor: "white",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      />
      {/* 헤더 콘텐츠 */}
      <div
        style={{
          width: isHome ? "360px" : "100%",
          height: "100%",
          padding: "20px 10px 10px 10px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
          zIndex: 1,
          margin: isHome ? "0 20px" : "0",
        }}
      >
        {/* 좌측 영역 */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          {/* 사용자 아이콘 - 22x22 영역 */}
          <div
            style={{
              width: "22px",
              height: "22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CircleUserRound size={22} strokeWidth={1.5} color="#6c757d" />
          </div>

          {/* 10px 간격 */}
          <div style={{ width: "10px" }} />

          {/* 우리집 텍스트 */}
          <span
            style={{
              fontFamily: "Paperlogy-5Medium, sans-serif",
              fontSize: "20px",
              color: "#374151",
            }}
          >
            우리집
          </span>

          {/* 10px 간격 */}
          <div style={{ width: "10px" }} />

          {/* 드롭다운 아이콘 */}
          <ChevronDown size={16} strokeWidth={1.5} color="#6c757d" />
        </div>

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
