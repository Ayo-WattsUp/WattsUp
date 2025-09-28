import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bell,
  TrendingUp,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { type NotificationItem } from "../../stores/notificationStore";
import { useNotificationStore } from "../../stores/notificationStore";

export default function Notifications() {
  const navigate = useNavigate();
  const { notifications, removeNotification, markAsRead, markAllAsRead } =
    useNotificationStore();
  const [swipedItemId, setSwipedItemId] = useState<string | null>(null);
  const [swipeTranslate, setSwipeTranslate] = useState<{
    [key: string]: number;
  }>({});

  // 디버깅용 로그
  console.log("📱 알림 페이지 현재 알림 목록:", notifications);

  const handleBack = () => {
    navigate(-1);
  };

  const handleMarkAsRead = (id: string) => {
    removeNotification(id);
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  const handleTouchStart = (e: React.TouchEvent, _notificationId: string) => {
    const touch = e.touches[0];
    (e.currentTarget as HTMLElement).dataset.startX = touch.clientX.toString();
    (e.currentTarget as HTMLElement).dataset.startY = touch.clientY.toString();
    setSwipedItemId(null); // 다른 열린 항목 닫기
  };

  const handleTouchMove = (e: React.TouchEvent, notificationId: string) => {
    const touch = e.touches[0];
    const startX = parseFloat(
      (e.currentTarget as HTMLElement).dataset.startX || "0"
    );
    const startY = parseFloat(
      (e.currentTarget as HTMLElement).dataset.startY || "0"
    );
    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    // 세로 스크롤인지 가로 스와이프인지 판단
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      e.preventDefault(); // 세로 스크롤 방지
      const translateX = Math.max(-120, Math.min(0, deltaX));
      setSwipeTranslate((prev) => ({ ...prev, [notificationId]: translateX }));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent, notificationId: string) => {
    const startX = parseFloat(
      (e.currentTarget as HTMLElement).dataset.startX || "0"
    );
    const endX = e.changedTouches[0].clientX;
    const deltaX = endX - startX;

    // 왼쪽으로 80px 이상 스와이프하면 바로 삭제
    if (deltaX < -80) {
      handleMarkAsRead(notificationId);
    } else {
      // 스와이프를 놓으면 원래 위치로 복귀
      setSwipeTranslate((prev) => ({ ...prev, [notificationId]: 0 }));
    }
  };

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

  const getUniformCardHeight = () => {
    // 각 알림의 예상 높이 계산
    const baseHeight = 80; // 기본 패딩과 아이콘 등의 높이
    const lineHeight = 18; // 한 줄의 높이

    let maxHeight = baseHeight;

    notifications.forEach((notification) => {
      // 메시지 길이에 따른 줄 수 계산 (대략적으로 카드 너비 280px 기준)
      const messageLines = Math.ceil(notification.message.length / 35);
      const cardHeight = baseHeight + (messageLines - 1) * lineHeight;
      maxHeight = Math.max(maxHeight, cardHeight);
    });

    return maxHeight;
  };

  return (
    <div
      style={{
        width: "400px",
        height: "800px",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* 헤더 */}
      <div
        style={{
          height: "60px",
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "white",
        }}
      >
        <button
          onClick={handleBack}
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
          <ArrowLeft size={20} color="#6b7280" />
        </button>

        <h1
          style={{
            fontSize: "18px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            color: "#1f2937",
            margin: 0,
          }}
        >
          알림
        </h1>

        <div style={{ width: "32px" }} />
      </div>

      {/* 모든 읽음으로 표시 */}
      {notifications.length > 0 && (
        <div
          style={{
            padding: "16px 20px",
            backgroundColor: "#f8f9fa",
          }}
        >
          <button
            onClick={handleMarkAllAsRead}
            style={{
              width: "100%",
              height: "40px",
              backgroundColor: "white",
              border: "none",
              color: "#3b82f6",
              fontSize: "14px",
              fontFamily: "Paperlogy-5Medium, sans-serif",
              cursor: "pointer",
              borderRadius: "20px",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#f1f5f9";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "white";
            }}
          >
            모든 알림 읽음으로 표시
          </button>
        </div>
      )}

      {/* 알림 목록 */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "0 20px",
          backgroundColor: "#f8f9fa",
        }}
      >
        {notifications.length === 0 ? (
          <div
            style={{
              padding: "60px 20px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            <Bell size={48} color="#d1d5db" style={{ marginBottom: "16px" }} />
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
          notifications.map((notification, index) => (
            <div
              key={notification.id}
              style={{
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* 삭제 버튼 배경 */}
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "4px",
                  bottom: "4px",
                  width: "120px",
                  backgroundColor: "#ef4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Trash2 size={20} color="white" />
              </div>

              {/* 알림 내용 */}
              <div
                onClick={() => handleMarkAsRead(notification.id)}
                onTouchStart={(e) => handleTouchStart(e, notification.id)}
                onTouchMove={(e) => handleTouchMove(e, notification.id)}
                onTouchEnd={(e) => handleTouchEnd(e, notification.id)}
                style={{
                  padding: "16px 20px",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease, transform 0.2s ease",
                  touchAction: "pan-y",
                  backgroundColor: "#f8f9fa",
                  transform: `translateX(${
                    swipeTranslate[notification.id] || 0
                  }px)`,
                  position: "relative",
                  zIndex: 1,
                  borderBottom:
                    index < notifications.length - 1
                      ? "1px solid #e5e7eb"
                      : "none",
                  minHeight: `${getUniformCardHeight()}px`,
                  display: "flex",
                  alignItems: "center",
                }}
                onMouseEnter={(e) => {
                  if (swipedItemId !== notification.id) {
                    e.currentTarget.style.backgroundColor = "#f1f5f9";
                  }
                }}
                onMouseLeave={(e) => {
                  if (swipedItemId !== notification.id) {
                    e.currentTarget.style.backgroundColor = "#f8f9fa";
                  }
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
                  <div style={{ flex: 1, minWidth: 0, position: "relative" }}>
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
                    </div>
                    <p
                      style={{
                        fontSize: "13px",
                        fontFamily: "Paperlogy-4Regular, sans-serif",
                        color: "#6b7280",
                        margin: "0 0 8px 0",
                        lineHeight: "1.4",
                        wordWrap: "break-word",
                        wordBreak: "keep-all",
                        overflowWrap: "break-word",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {notification.message}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        position: "relative",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          fontFamily: "Paperlogy-4Regular, sans-serif",
                          color: "#9ca3af",
                        }}
                      >
                        {new Date(notification.timestamp).toLocaleString(
                          "ko-KR",
                          {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </span>
                      {notification.button && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            // onClick이 함수인지 확인 후 실행
                            if (
                              typeof notification.button?.onClick === "function"
                            ) {
                              notification.button.onClick();
                            } else {
                              // 함수가 아닌 경우 기본 동작 (추천 페이지로 이동)
                              window.location.href =
                                "/recommend?productId=2052";
                            }
                          }}
                          style={{
                            backgroundColor: "#4A89FF",
                            color: "white",
                            border: "none",
                            borderRadius: "8px",
                            padding: "8px 16px",
                            fontSize: "12px",
                            fontFamily: "Paperlogy-5Medium, sans-serif",
                            cursor: "pointer",
                            transition: "background-color 0.2s ease",
                            position: "absolute",
                            right: "-100px",
                            top: "50%",
                            transform: "translateY(-50%)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#3B7AE8";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#4A89FF";
                          }}
                        >
                          {notification.button.text}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
