import { type ReactNode } from "react";
import { Bell, CircleUserRound, ChevronDown } from "lucide-react";

interface MobileLayoutProps {
  children: ReactNode;
}

export default function MobileLayout({ children }: MobileLayoutProps) {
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
        overflow: "hidden",
      }}
    >
      {/* 전체 컨테이너 - 패딩 20px */}
      <div
        style={{
          width: "320px",
          height: "700px",
          padding: "20px",
          position: "absolute",
          top: 0,
          left: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* 헤더 영역 - W: 320px, H: 60px */}
        <div
          style={{
            width: "100%",
            height: "60px",
            backgroundColor: "white",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            padding: "10px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* 좌측 영역 */}
          <div style={{ display: "flex", flexDirection: "row", alignItems: "center" }}>
            {/* 사용자 아이콘 - 40x40 영역에 10px 패딩 */}
            <div style={{
              width: "40px",
              height: "40px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "10px",
              boxSizing: "border-box"
            }}>
              <CircleUserRound size={20} strokeWidth={1.5} color="#6c757d" />
            </div>

            {/* 10px 간격 */}
            <div style={{ width: "10px" }} />

            {/* 우리집 텍스트 */}
            <span style={{ fontFamily: "Paperlogy-5Medium, sans-serif", fontSize: "16px", color: "#374151" }}>
              우리집
            </span>

            {/* 10px 간격 */}
            <div style={{ width: "10px" }} />

            {/* 드롭다운 아이콘 */}
            <ChevronDown size={16} strokeWidth={1.5} color="#6c757d" />
          </div>

          {/* 우측 벨 아이콘 - 40x40 영역에 10px 패딩 */}
          <button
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
              boxSizing: "border-box"
            }}
          >
            <Bell size={20} strokeWidth={1.5} color="#6c757d" />
          </button>
        </div>

        {/* 컨텐츠 영역 - W: 320px, H: 580px */}
        <div
          style={{
            width: "100%",
            height: "580px",
            backgroundColor: "#f8f9fa",
            overflowY: "auto",
            padding: "10px",
            boxSizing: "border-box",
          }}
        >
          {children}
        </div>

        {/* 푸터 영역 - W: 320px, H: 60px */}
        <div
          style={{
            width: "100%",
            height: "60px",
            backgroundColor: "white",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 -2px 8px rgba(0,0,0,0.1)",
            padding: "10px",
            boxSizing: "border-box",
          }}
        >
          <span style={{ color: "#6c757d", fontSize: "14px" }}>푸터 영역</span>
        </div>
      </div>
    </div>
  );
}