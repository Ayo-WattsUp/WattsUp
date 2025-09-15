import { Bell } from "lucide-react";

interface BadgeProps {
  count?: number;
  children: React.ReactNode;
}

function Badge({ count = 0, children }: BadgeProps) {
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      {children}
      {count > 0 && (
        <div
          style={{
            position: "absolute",
            top: "-6px",
            right: "-6px",
            backgroundColor: "#f44336",
            color: "white",
            borderRadius: "50%",
            minWidth: "20px",
            height: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "12px",
            fontWeight: "600",
            fontFamily:
              "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            boxShadow: "0 2px 4px rgba(0, 0, 0, 0.2)",
            zIndex: 1,
          }}
        >
          {count > 99 ? "99+" : count}
        </div>
      )}
    </div>
  );
}

interface HeaderProps {
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export default function Header({
  notificationCount = 3,
  onNotificationClick,
}: HeaderProps) {
  return (
    <header
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "8px 20px",
        paddingTop: "calc(16px + env(safe-area-inset-top))", // iOS 안전 영역 고려
        backgroundColor: "white",
        boxShadow: "0 1px 4px rgba(0, 0, 0, 0.1)",
        zIndex: 1000,
      }}
    >
      {/* 로고 영역 */}
      <div style={{ display: "flex", alignItems: "center" }}>
        <img
          src="/logo/WattsupLogo-M.svg"
          alt="Watt's Up Logo"
          style={{
            height: "24px",
            width: "auto",
          }}
        />
      </div>

      {/* 알림 버튼 영역 */}
      <div style={{ display: "flex", alignItems: "center" }}>
        <button
          onClick={onNotificationClick}
          style={{
            backgroundColor: "transparent",
            border: "none",
            borderRadius: "50%",
            padding: "8px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            transition: "background-color 0.2s ease",
          }}
          onTouchStart={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(0, 136, 254, 0.1)";
          }}
          onTouchEnd={(e) => {
            setTimeout(() => {
              e.currentTarget.style.backgroundColor = "transparent";
            }, 150);
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(0, 136, 254, 0.05)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          <Badge count={notificationCount}>
            <Bell size={20} strokeWidth={2} color="#6c757d" />
          </Badge>
        </button>
      </div>
    </header>
  );
}
