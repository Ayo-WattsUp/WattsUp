import { useState, useEffect } from "react";

interface WeeklyCalendarProps {
  peakDay: string; // "월", "화", "수", "목", "금", "토", "일"
}

export default function WeeklyCalendar({ peakDay }: WeeklyCalendarProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [hasCircled, setHasCircled] = useState(false);

  const weekDays = ["월", "화", "수", "목", "금", "토", "일"];
  const targetIndex = weekDays.findIndex((day) => day === peakDay);

  useEffect(() => {
    const flipToTargetDay = async () => {
      if (targetIndex === -1 || targetIndex === 0) {
        // 월요일이거나 찾을 수 없으면 바로 동그라미 그리기
        setTimeout(() => setHasCircled(true), 1000);
        return;
      }

      // 목표 페이지까지 순차적으로 넘기기
      for (let i = 0; i < targetIndex; i++) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        setIsFlipping(true);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setCurrentPage((prev) => prev + 1);
        await new Promise((resolve) => setTimeout(resolve, 100));
        setIsFlipping(false);
      }

      // 목표 페이지에 도달하면 동그라미 그리기
      setTimeout(() => {
        setHasCircled(true);
      }, 800);
    };

    flipToTargetDay();
  }, [targetIndex]);

  const getCurrentDayDisplay = () => {
    return weekDays[currentPage] || "월";
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "#6eccdf",
        borderRadius: "8px",
        overflow: "hidden",
      }}
    >
      {/* 스케치패드 배경 */}
      <div
        style={{
          position: "absolute",
          top: "20px",
          left: "20px",
          right: "20px",
          bottom: "20px",
          background: "#fafafa",
          borderRadius: "4px",
          boxShadow: "0px 3px 12px -2px rgba(0,0,0,0.75)",
          zIndex: 1,
          overflow: "hidden",
        }}
      >
        {/* 종이 질감 */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundImage: `
            linear-gradient(#e5e7eb 1px, transparent 1px),
            linear-gradient(90deg, #e5e7eb 1px, transparent 1px)
          `,
            backgroundSize: "20px 20px",
            opacity: 0.3,
            borderRadius: "4px",
          }}
        />

        {/* 스케치패드 내용 */}
        <div
          style={{
            width: "100%",
            height: "100%",
            position: "relative",
            zIndex: 2,
          }}
        >
          {/* 달력 위쪽 바인딩 라인 */}
          <div
            style={{
              position: "absolute",
              top: "40px",
              left: "0",
              right: "0",
              height: "3px",
              background:
                "linear-gradient(to right, #e5e7eb 0%, #9ca3af 50%, #e5e7eb 100%)",
              boxShadow: "0 1px 2px rgba(0, 0, 0, 0.1)",
            }}
          />

          {/* 달력 구멍들 */}
          <div
            style={{
              position: "absolute",
              top: "20px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              gap: "15px",
            }}
          >
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: "#ffffff",
                  border: "2px solid #9ca3af",
                  boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.2)",
                }}
              />
            ))}
          </div>

          {/* 피크 데이 라벨 */}
          <div
            style={{
              position: "absolute",
              top: "15px",
              left: "15px",
              fontSize: "14px",
              fontFamily: "Paperlogy-4Regular",
              fontWeight: "400",
              color: "#6b7280",
              letterSpacing: "0.5px",
            }}
          >
            피크 데이
          </div>

          {/* 요일 텍스트 - 중앙 배치 */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(-1deg)",
              fontSize: "48px",
              fontFamily: "Paperlogy-6SemiBold",
              fontWeight: "600",
              color: "#2d3748",
              zIndex: 3,
              textAlign: "center",
              letterSpacing: "2px",
              textShadow: "1px 1px 2px rgba(0, 0, 0, 0.1)",
            }}
          >
            {getCurrentDayDisplay()}요일
          </div>

          {/* 손그림 동그라미 애니메이션 */}
          {currentPage === targetIndex && hasCircled && (
            <svg
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "200px",
                height: "140px",
                zIndex: 4,
              }}
            >
              <ellipse
                cx="100"
                cy="70"
                rx="80"
                ry="45"
                fill="none"
                stroke="#dc2626"
                strokeWidth="3"
                strokeLinecap="round"
                style={{
                  strokeDasharray: "400",
                  strokeDashoffset: "400",
                  animation: "drawHandCircle 2.5s ease-out forwards",
                  filter: "drop-shadow(1px 1px 2px rgba(0, 0, 0, 0.2))",
                }}
              />
            </svg>
          )}

          {/* 리얼한 손 애니메이션 */}
          {currentPage === targetIndex && hasCircled && (
            <div
              style={{
                position: "absolute",
                left: "calc(50% + 80px)",
                top: "calc(50% - 45px)",
                width: "80px",
                height: "80px",
                zIndex: 5,
                animation: "handMovement 2.5s linear forwards",
                animationDelay: "0s",
                transformOrigin: "center center",
              }}
            >
              <img
                src="https://raw.githubusercontent.com/HectorVilas/odin-tic-tac-toe/main/media/images/hand.png"
                alt="drawing hand"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  filter:
                    "drop-shadow(2px 2px 4px rgba(0, 0, 0, 0.3))  sepia(100%) saturate(100%) hue-rotate(15deg) brightness(1.o1) contrast(1.1)",
                  transformOrigin: "50% 50%",
                }}
              />
            </div>
          )}
        </div>

        {/* 페이지 넘기는 애니메이션 */}
        {isFlipping && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              background: "#fafafa",
              zIndex: 6,
              transformOrigin: "bottom",
              animation: "pageFlipUp 1.0s ease-out forwards",
              boxShadow: "0 2px 10px rgba(0, 0, 0, 0.2)",
              borderRadius: "4px",
            }}
          >
            {/* 넘어가는 페이지의 그리드 패턴 */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundImage: `
                linear-gradient(#e5e7eb 1px, transparent 1px),
                linear-gradient(90deg, #e5e7eb 1px, transparent 1px)
              `,
                backgroundSize: "20px 20px",
                opacity: 0.3,
                borderRadius: "4px",
              }}
            />

            {/* 넘어가는 페이지의 달력 디자인 */}
            {/* 달력 위쪽 바인딩 라인 */}
            <div
              style={{
                position: "absolute",
                top: "40px",
                left: "0",
                right: "0",
                height: "3px",
                background:
                  "linear-gradient(to right, #e5e7eb 0%, #9ca3af 50%, #e5e7eb 100%)",
                boxShadow: "0 1px 2px rgba(0, 0, 0, 0.1)",
              }}
            />

            {/* 달력 구멍들 */}
            <div
              style={{
                position: "absolute",
                top: "20px",
                left: "50%",
                transform: "translateX(-50%)",
                display: "flex",
                gap: "15px",
              }}
            >
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#ffffff",
                    border: "2px solid #9ca3af",
                    boxShadow: "inset 0 1px 2px rgba(0, 0, 0, 0.2)",
                  }}
                />
              ))}
            </div>

            {/* 피크 데이 라벨 */}
            <div
              style={{
                position: "absolute",
                top: "15px",
                left: "15px",
                fontSize: "14px",
                fontFamily: "Paperlogy-4Regular",
                fontWeight: "400",
                color: "#6b7280",
                letterSpacing: "0.5px",
              }}
            >
              피크 데이
            </div>

            {/* 넘어가는 페이지의 요일 텍스트 */}
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%) rotate(-1deg)",
                fontSize: "48px",
                fontFamily: "Paperlogy-6SemiBold",
                fontWeight: "600",
                color: "#2d3748",
                textAlign: "center",
                letterSpacing: "2px",
                textShadow: "1px 1px 2px rgba(0, 0, 0, 0.1)",
              }}
            >
              {weekDays[currentPage]}요일
            </div>
          </div>
        )}
      </div>

      {/* CSS 애니메이션 정의 */}
      <style>{`
        @keyframes pageFlipUp {
          0% {
            transform: translateY(0%) scaleY(1);
            transform-origin: bottom;
            opacity: 1;
          }
          20% {
            transform: translateY(-10%) scaleY(0.9);
            transform-origin: bottom;
            opacity: 0.9;
          }
          40% {
            transform: translateY(-30%) scaleY(0.7);
            transform-origin: bottom;
            opacity: 0.8;
          }
          60% {
            transform: translateY(-60%) scaleY(0.4);
            transform-origin: bottom;
            opacity: 0.6;
          }
          80% {
            transform: translateY(-90%) scaleY(0.1);
            transform-origin: bottom;
            opacity: 0.3;
          }
          100% {
            transform: translateY(-100%) scaleY(0);
            transform-origin: bottom;
            opacity: 0;
          }
        }

        @keyframes drawHandCircle {
          0% {
            stroke-dashoffset: 400;
            opacity: 0;
          }
          20% {
            opacity: 0.5;
          }
          100% {
            stroke-dashoffset: 0;
            opacity: 1;
          }
        }

        @keyframes handMovement {
          0% {
            left: calc(50% + 80px);
            top: calc(50% - 45px);
            transform: scale(0.8);
            opacity: 0;
          }
          10% {
            left: calc(50% + 80px);
            top: calc(50% - 45px);
            transform: scale(0.9);
            opacity: 0.7;
          }
          25% {
            left: calc(50% + 56px);
            top: calc(50% + 32px);
            transform: scale(1);
            opacity: 1;
          }
          40% {
            left: calc(50% + 0px);
            top: calc(50% + 45px);
            transform: scale(1);
            opacity: 1;
          }
          55% {
            left: calc(50% - 56px);
            top: calc(50% + 32px);
            transform: scale(1);
            opacity: 1;
          }
          70% {
            left: calc(50% - 80px);
            top: calc(50% - 45px);
            transform: scale(1);
            opacity: 1;
          }
          85% {
            left: calc(50% - 56px);
            top: calc(50% - 32px);
            transform: scale(1);
            opacity: 1;
          }
          95% {
            left: calc(50% + 0px);
            top: calc(50% - 45px);
            transform: scale(1);
            opacity: 1;
          }
          100% {
            left: calc(50% + 80px);
            top: calc(50% - 45px);
            transform: scale(1);
            opacity: 0.5;
          }
        }

      `}</style>
    </div>
  );
}
