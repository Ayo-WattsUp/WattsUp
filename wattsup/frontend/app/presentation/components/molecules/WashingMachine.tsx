// import React from 'react';

interface WashingMachineProps {
  isOn: boolean;
  onToggle: () => void;
}

export function WashingMachine({ isOn, onToggle }: WashingMachineProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        position: "relative",
        paddingBottom: "20px",
      }}
    >
      <div
        onClick={onToggle}
        style={{
          position: "relative",
          width: "90%",
          height: "60%",
          background: "linear-gradient(145deg, #f0f0f0, #e0e0e0)",
          borderRadius: "8px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          overflow: "hidden",
          cursor: "pointer",
          animation: isOn ? "washing-shake 3s ease-in-out infinite" : "none",
          transformOrigin: "50% 120%",
        }}
      >
        {/* 세제함 */}
        <div
          style={{
            position: "absolute",
            top: "8px",
            left: "8px",
            width: "30px",
            height: "15px",
            border: "1px solid #999",
            background: "#f5f5f5",
            borderRadius: "0 0 4px 0",
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: "2px",
              right: "2px",
              width: "20px",
              height: "4px",
              background: "#999",
              borderRadius: "0 0 2px 0",
            }}
          />
        </div>

        {/* 컨트롤 패널 */}
        <div
          style={{
            position: "absolute",
            left: "45px",
            top: "10px",
            width: "15px",
            height: "8px",
            background: "#333",
            borderRadius: "2px",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: "2px",
              top: "1px",
              width: "3px",
              height: "6px",
              borderRadius: "50%",
              background: isOn ? "#4ade80" : "#6b7280",
              animation: isOn ? "pulse 1s infinite" : "none",
            }}
          />
        </div>

        {/* 세탁기 문 (원형 창) */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "60%",
            transform: "translate(-50%, -50%)",
            width: "70px",
            height: "70px",
            background: "white",
            borderRadius: "50%",
            border: "3px solid #999",
            overflow: "hidden",
            boxShadow: "inset 0 2px 8px rgba(0,0,0,0.2)",
          }}
        >
          {/* 문 반사광 */}
          <div
            style={{
              position: "absolute",
              top: "2px",
              left: "2px",
              width: "60px",
              height: "60px",
              borderRadius: "50%",
              opacity: 0.3,
              background:
                "radial-gradient(circle at 30% 30%, white 20%, transparent 50%)",
            }}
          />

          {/* 드럼 내부 */}
          <div
            style={{
              position: "absolute",
              width: "55px",
              height: "55px",
              borderRadius: "50%",
              background: "#333",
              overflow: "hidden",
              top: "5px",
              left: "5px",
              animation: isOn ? "washing-spin 4s linear infinite" : "none",
            }}
          >
            {/* 드럼 구멍들 */}
            <div
              style={{
                position: "absolute",
                inset: "8px",
                borderRadius: "50%",
              }}
            >
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    width: "3px",
                    height: "3px",
                    background: "#555",
                    borderRadius: "50%",
                    top: "50%",
                    left: "50%",
                    transform: `translate(-50%, -50%) rotate(${i * 45}deg) translateY(-12px)`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* 고정된 물 효과 - 드럼과 같은 위치지만 z-index로 위에 */}
          {isOn && (
            <div
              style={{
                position: "absolute",
                top: "5px",
                left: "5px",
                width: "55px",
                height: "55px",
                borderRadius: "50%",
                overflow: "hidden",
                zIndex: 3,
                pointerEvents: "none",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  bottom: "5px",
                  left: "0",
                  right: "0",
                  top: "5px",
                  overflow: "hidden",
                  borderRadius: "50%",
                }}
              >
                {/* 하단 물 - 파도 아래 영역 채움 */}
                <div
                  style={{
                    position: "absolute",
                    top: "30px",
                    left: "0",
                    right: "0",
                    bottom: "0",
                    background: "#93c5fd",
                    opacity: 0.6,
                    borderRadius: "50%",
                  }}
                />

                {/* 상단 웨이브 레이어 1 */}
                <div
                  style={{
                    position: "absolute",
                    top: "10px",
                    left: "0",
                    right: "0",
                    height: "25px",
                    background: "#bfdbfe",
                    opacity: 0.7,
                    animation: "water-wave-1 2s ease-in-out infinite",
                  }}
                />

                {/* 상단 웨이브 레이어 2 */}
                <div
                  style={{
                    position: "absolute",
                    top: "15px",
                    left: "0",
                    right: "0",
                    height: "20px",
                    background: "#93c5fd",
                    opacity: 0.5,
                    animation: "water-wave-2 1.8s ease-in-out infinite 0.3s",
                  }}
                />

                {/* 고정된 거품 효과 */}
                <div
                  style={{
                    position: "absolute",
                    top: "20%",
                    left: "30%",
                    width: "2px",
                    height: "2px",
                    background: "white",
                    borderRadius: "50%",
                    opacity: 0.9,
                    animation: "bubble-float 2s ease-in-out infinite",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "10%",
                    right: "35%",
                    width: "1.5px",
                    height: "1.5px",
                    background: "white",
                    borderRadius: "50%",
                    opacity: 0.7,
                    animation: "bubble-float 2.5s ease-in-out infinite 0.5s",
                  }}
                />
              </div>
            </div>
          )}

          {/* 독립적인 세탁물 - 드럼과 분리된 별도 레이어 */}
          {isOn && (
            <div
              style={{
                position: "absolute",
                top: "5px",
                left: "5px",
                width: "55px",
                height: "55px",
                borderRadius: "50%",
                overflow: "hidden",
                zIndex: 4,
                pointerEvents: "none",
              }}
            >
              {/* 세탁물 1 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "14px",
                  left: "8px",
                  width: "25px",
                  height: "15px",
                  background: "#22c55e",
                  borderRadius: "40%",
                  opacity: 0.8,
                  animation: "laundry-tumble-1 5s ease-in-out infinite",
                }}
              />
              {/* 세탁물 2 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "10px",
                  right: "12px",
                  width: "20px",
                  height: "12px",
                  background: "#3b82f6",
                  borderRadius: "60%",
                  opacity: 0.7,
                  animation: "laundry-tumble-2 6s ease-in-out infinite 1s",
                }}
              />
            </div>
          )}
        </div>

        {/* 브랜드 라벨 */}
        <div
          style={{
            position: "absolute",
            top: "4px",
            right: "8px",
            fontSize: "6px",
            opacity: 0.6,
            color: "#333",
          }}
        >
          SAMSUNG
        </div>

        {/* 상태 표시등들 */}
        <div
          style={{
            position: "absolute",
            top: "4px",
            left: "65px",
            display: "flex",
            gap: "2px",
          }}
        >
          <div
            style={{
              width: "3px",
              height: "3px",
              borderRadius: "50%",
              background: isOn ? "#3b82f6" : "#9ca3af",
              animation: isOn ? "pulse 1s infinite" : "none",
            }}
          />
          <div
            style={{
              width: "3px",
              height: "3px",
              borderRadius: "50%",
              background: isOn ? "#22c55e" : "#9ca3af",
              animation: isOn ? "pulse 1s infinite" : "none",
              animationDelay: "0.5s",
            }}
          />
        </div>
      </div>

      {/* CSS 애니메이션 - 로더 기반 */}
      <style>{`
        @keyframes washing-shake {
          65%, 80%, 88%, 96% {
            transform: rotate(0.5deg);
          }
          50%, 75%, 84%, 92% {
            transform: rotate(-0.5deg);
          }
          0%, 50%, 100% {
            transform: rotate(0deg);
          }
        }

        @keyframes washing-spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* 물 웨이브 애니메이션 - 상단 파도 효과 */
        @keyframes water-wave-1 {
          0% {
            clip-path: polygon(0% 80%, 20% 60%, 40% 80%, 60% 70%, 80% 85%, 100% 75%, 100% 100%, 0% 100%);
          }
          25% {
            clip-path: polygon(0% 70%, 20% 50%, 40% 65%, 60% 55%, 80% 75%, 100% 65%, 100% 100%, 0% 100%);
          }
          50% {
            clip-path: polygon(0% 75%, 20% 85%, 40% 50%, 60% 70%, 80% 60%, 100% 80%, 100% 100%, 0% 100%);
          }
          75% {
            clip-path: polygon(0% 85%, 20% 75%, 40% 90%, 60% 55%, 80% 70%, 100% 85%, 100% 100%, 0% 100%);
          }
          100% {
            clip-path: polygon(0% 80%, 20% 60%, 40% 80%, 60% 70%, 80% 85%, 100% 75%, 100% 100%, 0% 100%);
          }
        }

        @keyframes water-wave-2 {
          0% {
            clip-path: polygon(0% 85%, 15% 65%, 35% 85%, 55% 80%, 75% 70%, 95% 85%, 100% 100%, 0% 100%);
          }
          33% {
            clip-path: polygon(0% 75%, 15% 55%, 35% 70%, 55% 60%, 75% 80%, 95% 65%, 100% 100%, 0% 100%);
          }
          66% {
            clip-path: polygon(0% 80%, 15% 90%, 35% 55%, 55% 75%, 75% 50%, 95% 70%, 100% 100%, 0% 100%);
          }
          100% {
            clip-path: polygon(0% 85%, 15% 65%, 35% 85%, 55% 80%, 75% 70%, 95% 85%, 100% 100%, 0% 100%);
          }
        }

        /* 좌우로 흐르는 파도 애니메이션 */
        @keyframes wave-flow-1 {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(33.33%);
          }
        }

        @keyframes wave-flow-2 {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(25%);
          }
        }

        @keyframes water-wave-3 {
          0%, 100% {
            transform: translateY(-1px) scaleY(1.0);
            opacity: 0.3;
          }
          40% {
            transform: translateY(1px) scaleY(0.9);
            opacity: 0.4;
          }
          80% {
            transform: translateY(-2px) scaleY(1.15);
            opacity: 0.2;
          }
        }

        @keyframes bubble-float {
          0% {
            transform: translateY(0px) scale(1);
            opacity: 0;
          }
          20% {
            transform: translateY(-3px) scale(1.2);
            opacity: 0.8;
          }
          40% {
            transform: translateY(-6px) scale(0.9);
            opacity: 1;
          }
          60% {
            transform: translateY(-9px) scale(1.1);
            opacity: 0.6;
          }
          80% {
            transform: translateY(-12px) scale(0.8);
            opacity: 0.3;
          }
          100% {
            transform: translateY(-15px) scale(0.5);
            opacity: 0;
          }
        }

        /* 세탁물이 드럼과 반대로 회전 */
        @keyframes laundry-counter-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }

        /* 세탁물의 하단 섞임 효과 */
        @keyframes laundry-tumble-1 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
          }
          20% {
            transform: translateX(6px) translateY(2px) rotate(15deg) scale(0.9);
          }
          40% {
            transform: translateX(12px) translateY(5px) rotate(-10deg) scale(1.1);
          }
          60% {
            transform: translateX(8px) translateY(8px) rotate(25deg) scale(0.8);
          }
          80% {
            transform: translateX(-2px) translateY(6px) rotate(-5deg) scale(1.0);
          }
        }

        @keyframes laundry-tumble-2 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
          }
          25% {
            transform: translateX(-4px) translateY(3px) rotate(-20deg) scale(1.1);
          }
          50% {
            transform: translateX(-10px) translateY(7px) rotate(12deg) scale(0.9);
          }
          75% {
            transform: translateX(-6px) translateY(9px) rotate(-8deg) scale(0.8);
          }
        }

      `}</style>
    </div>
  );
}
