import { X, Bell, TrendingUp, AlertTriangle } from "lucide-react";
import {
  mockNotifications,
  type NotificationItem,
} from "../../../shared/data/mockData";

interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAsRead: (id: number) => void;
}

export default function NotificationModal({
  isOpen,
  onClose,
  notifications = mockNotifications,
  onMarkAsRead,
}: NotificationModalProps) {
  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case "warning":
        return <AlertTriangle size={20} color="#f59e0b" />;
      case "success":
        return <TrendingUp size={20} color="#10b981" />;
      case "error":
        return <AlertTriangle size={20} color="#ef4444" />;
      default:
        return <Bell size={20} color="#3b82f6" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "warning":
        return "#fef3c7";
      case "success":
        return "#d1fae5";
      case "error":
        return "#fee2e2";
      default:
        return "#dbeafe";
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        backgroundColor: "rgba(0, 0, 0, 0.3)",
        zIndex: 1000,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        animation: isOpen ? "fadeIn 0.3s ease-out" : "fadeOut 0.3s ease-out",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "400px",
          maxHeight: "500px",
          backgroundColor: "white",
          borderTopLeftRadius: "20px",
          borderTopRightRadius: "20px",
          borderBottomLeftRadius: "0px",
          borderBottomRightRadius: "0px",
          boxShadow: "0 -10px 30px rgba(0,0,0,0.2)",
          overflow: "hidden",
          position: "relative",
          marginBottom: "60px", // 푸터 높이만큼 여백
          animation: isOpen
            ? "slideUp 0.3s ease-out"
            : "slideDown 0.3s ease-out",
          transform: isOpen ? "translateY(0)" : "translateY(100%)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid #f3f4f6",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h2
            style={{
              fontSize: "20px",
              fontFamily: "Paperlogy-6SemiBold, sans-serif",
              color: "#1f2937",
              margin: 0,
            }}
          >
            알림
          </h2>
          <button
            onClick={onClose}
            style={{
              width: "32px",
              height: "32px",
              backgroundColor: "transparent",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={20} color="#6b7280" />
          </button>
        </div>

        {/* 알림 목록 */}
        <div
          style={{
            maxHeight: "480px",
            overflowY: "auto",
            padding: "0",
          }}
        >
          {notifications.length === 0 ? (
            <div
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#6b7280",
              }}
            >
              <Bell
                size={48}
                color="#d1d5db"
                style={{ marginBottom: "16px" }}
              />
              <p
                style={{
                  fontSize: "16px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                  margin: 0,
                }}
              >
                새로운 알림이 없습니다
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                onClick={() => onMarkAsRead(notification.id)}
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #f3f4f6",
                  backgroundColor: notification.isRead ? "white" : "#f8fafc",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f1f5f9";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = notification.isRead
                    ? "white"
                    : "#f8fafc";
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                  }}
                >
                  {/* 아이콘 */}
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      backgroundColor: getTypeColor(notification.type),
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {getIcon(notification.type)}
                  </div>

                  {/* 내용 */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "4px",
                      }}
                    >
                      <h3
                        style={{
                          fontSize: "14px",
                          fontFamily: "Paperlogy-5Medium, sans-serif",
                          color: "#1f2937",
                          margin: 0,
                        }}
                      >
                        {notification.title}
                      </h3>
                      {!notification.isRead && (
                        <div
                          style={{
                            width: "8px",
                            height: "8px",
                            backgroundColor: "#3b82f6",
                            borderRadius: "50%",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </div>
                    <p
                      style={{
                        fontSize: "13px",
                        fontFamily: "Paperlogy-4Regular, sans-serif",
                        color: "#6b7280",
                        margin: "0 0 8px 0",
                        lineHeight: "1.4",
                      }}
                    >
                      {notification.message}
                    </p>
                    <span
                      style={{
                        fontSize: "12px",
                        fontFamily: "Paperlogy-4Regular, sans-serif",
                        color: "#9ca3af",
                      }}
                    >
                      {notification.time}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 푸터 */}
        {notifications.length > 0 && (
          <div
            style={{
              padding: "16px 20px",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "#f9fafb",
            }}
          >
            <button
              style={{
                width: "100%",
                height: "40px",
                backgroundColor: "transparent",
                border: "none",
                color: "#3b82f6",
                fontSize: "14px",
                fontFamily: "Paperlogy-5Medium, sans-serif",
                cursor: "pointer",
                borderRadius: "8px",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#f1f5f9";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              모든 알림 읽음으로 표시
            </button>
          </div>
        )}
      </div>

      {/* CSS 애니메이션 */}
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes fadeOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }

        @keyframes slideDown {
          from {
            transform: translateY(0);
          }
          to {
            transform: translateY(100%);
          }
        }
      `}</style>
    </div>
  );
}
