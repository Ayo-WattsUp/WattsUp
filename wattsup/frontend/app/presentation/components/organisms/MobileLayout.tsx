import { type ReactNode } from "react";
import {
  Bell,
  CircleUserRound,
  ChevronDown,
  Zap,
  ChartColumn,
  House,
  UserRound,
} from "lucide-react";

interface MobileLayoutProps {
  children: ReactNode;
  isHome?: boolean;
}

export default function MobileLayout({
  children,
  isHome = false,
}: MobileLayoutProps) {
  return (
    <div
      style={{
        width: "400px",
        height: "810px",
        margin: "0 auto",
        backgroundColor: "#f8f9fa",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        position: "relative",
        overflowY: "hidden",
        overflowX: "visible",
      }}
    >
      {/* 전체 컨테이너 - 패딩 20px */}
      <div
        style={{
          width: isHome ? "400px" : "360px",
          height: "770px",
          position: "absolute",
          top: "max(20px, env(safe-area-inset-top))",
          left: isHome ? "0px" : "20px",
          display: "flex",
          flexDirection: "column",
          overflow: "visible",
        }}
      >
        {/* 헤더 영역 */}
        <div
          style={{
            width: "100%",
            height: "60px",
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
              height: "80px",
              backgroundColor: "white",
              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            }}
          />
          {/* 헤더 콘텐츠 */}
          <div
            style={{
              width: isHome ? "360px" : "100%",
              height: "100%",
              padding: "10px",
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
              {/* 사용자 아이콘 - 40x40 영역에 10px 패딩 */}
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "10px",
                  boxSizing: "border-box",
                }}
              >
                <CircleUserRound size={20} strokeWidth={1.5} color="#6c757d" />
              </div>

              {/* 10px 간격 */}
              <div style={{ width: "10px" }} />

              {/* 우리집 텍스트 */}
              <span
                style={{
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  fontSize: "16px",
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
              }}
            >
              <Bell size={20} strokeWidth={1.5} color="#6c757d" />
            </button>
          </div>
        </div>

        {/* 컨텐츠 영역 - W: 320px, H: 580px */}
        <div
          style={{
            width: "100%",
            height: "640px",
            backgroundColor: "#f8f9fa",
            overflowY: "auto",
            overflowX: "visible",
          }}
        >
          {children}
        </div>

        {/* 푸터 영역 */}
        <div
          style={{
            width: "100%",
            height: "60px",
            position: "relative",
          }}
        >
          {/* 푸터 배경 */}
          <div
            style={{
              position: "absolute",
              bottom: "-20px",
              left: isHome ? "0px" : "-20px",
              width: "400px",
              height: "80px",
              backgroundColor: "white",
              boxShadow: "0 -2px 8px rgba(0,0,0,0.1)",
            }}
          />
          {/* 푸터 콘텐츠 */}
          <div
            style={{
              width: isHome ? "360px" : "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px",
              boxSizing: "border-box",
              position: "relative",
              zIndex: 1,
              margin: isHome ? "0 20px" : "0",
            }}
          >
            {/* 홈 탭 */}
            <button
              style={{
                flex: "1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0",
                color: "#0088FE",
              }}
            >
              <House size={16} strokeWidth={2.5} color="#0088FE" />
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  fontWeight: "600",
                  color: "#0088FE",
                  marginTop: "2px",
                }}
              >
                홈
              </span>
            </button>

            {/* 기기 탭 */}
            <button
              style={{
                flex: "1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0",
                color: "#6c757d",
              }}
            >
              <Zap size={16} strokeWidth={2} color="#6c757d" />
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  fontWeight: "400",
                  color: "#6c757d",
                  marginTop: "2px",
                }}
              >
                기기
              </span>
            </button>

            {/* 패턴 탭 */}
            <button
              style={{
                flex: "1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0",
                color: "#6c757d",
              }}
            >
              <ChartColumn size={16} strokeWidth={2} color="#6c757d" />
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  fontWeight: "400",
                  color: "#6c757d",
                  marginTop: "2px",
                }}
              >
                패턴
              </span>
            </button>

            {/* 프로필 탭 */}
            <button
              style={{
                flex: "1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "0",
                color: "#6c757d",
              }}
            >
              <UserRound size={16} strokeWidth={2} color="#6c757d" />
              <span
                style={{
                  fontSize: "10px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  fontWeight: "400",
                  color: "#6c757d",
                  marginTop: "2px",
                }}
              >
                프로필
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
