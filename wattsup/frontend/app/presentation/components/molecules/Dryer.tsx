// import React from 'react';

interface DryerProps {
  isOn: boolean;
  onToggle: () => void;
}

export function Dryer({ isOn, onToggle }: DryerProps) {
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
          background: "linear-gradient(145deg, #f5f5f5, #e5e5e5)", // 약간 더 밝은 회색
          borderRadius: "8px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          overflow: "hidden",
          cursor: "pointer",
          animation: isOn ? "dryer-vibrate 2s ease-in-out infinite" : "none",
          transformOrigin: "50% 120%",
        }}
      >
        {/* 린트 필터 - 건조기 특징 */}
        <div
          style={{
            position: "absolute",
            top: "8px",
            left: "8px",
            width: "30px",
            height: "15px",
            border: "1px solid #999",
            background: "#f0f0f0",
            borderRadius: "0 0 4px 0",
          }}
        >
          {/* 필터 격자 무늬 - 건조기 구별점 */}
          <div
            style={{
              position: "absolute",
              top: "2px",
              left: "2px",
              width: "26px",
              height: "2px",
              background: "repeating-linear-gradient(90deg, #ccc 0px, #ccc 2px, transparent 2px, transparent 4px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              top: "5px",
              left: "2px",
              width: "26px",
              height: "2px",
              background: "repeating-linear-gradient(90deg, #ccc 0px, #ccc 2px, transparent 2px, transparent 4px)",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "2px",
              right: "2px",
              width: "8px",
              height: "4px",
              background: "#bbb",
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
              background: isOn ? "#f97316" : "#6b7280", // 주황색으로 변경 (건조기 특성)
              animation: isOn ? "pulse 1s infinite" : "none",
            }}
          />
        </div>

        {/* 건조기 문 (원형 창) */}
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
              background: "#444",
              overflow: "hidden",
              top: "5px",
              left: "5px",
              animation: isOn ? "dryer-spin 3s linear infinite" : "none",
            }}
          >
            {/* 드럼 구멍들 - 건조기용으로 더 많고 다른 패턴 */}
            <div
              style={{
                position: "absolute",
                inset: "6px",
                borderRadius: "50%",
              }}
            >
              {/* 내부 원형 구멍들 */}
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    width: "2px",
                    height: "2px",
                    background: "#666",
                    borderRadius: "50%",
                    top: "50%",
                    left: "50%",
                    transform: `translate(-50%, -50%) rotate(${i * 45}deg) translateY(-10px)`,
                  }}
                />
              ))}
              {/* 외부 원형 구멍들 */}
              {[...Array(12)].map((_, i) => (
                <div
                  key={`outer-${i}`}
                  style={{
                    position: "absolute",
                    width: "1.5px",
                    height: "1.5px",
                    background: "#666",
                    borderRadius: "50%",
                    top: "50%",
                    left: "50%",
                    transform: `translate(-50%, -50%) rotate(${i * 30}deg) translateY(-16px)`,
                  }}
                />
              ))}
            </div>

            {/* 드럼 내부 리프터 (건조기 특징) - 더 두드러지게 */}
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: "35px",
                height: "1.5px",
                background: "#666",
                transform: "translate(-50%, -50%)",
                borderRadius: "1px",
                boxShadow: "0 1px 1px rgba(0,0,0,0.3)",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: "1.5px",
                height: "35px",
                background: "#666",
                transform: "translate(-50%, -50%)",
                borderRadius: "1px",
                boxShadow: "1px 0 1px rgba(0,0,0,0.3)",
              }}
            />
            {/* 추가 리프터 (건조기만의 특징) */}
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: "25px",
                height: "1px",
                background: "#777",
                transform: "translate(-50%, -50%) rotate(45deg)",
                borderRadius: "1px",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                width: "25px",
                height: "1px",
                background: "#777",
                transform: "translate(-50%, -50%) rotate(-45deg)",
                borderRadius: "1px",
              }}
            />
          </div>

          {/* 열풍 효과 - 더 강화된 버전 */}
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
              {/* 중앙 열기 효과 - 가장 강한 효과 */}
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,140,0,0.7) 0%, rgba(255,165,0,0.4) 40%, transparent 70%)",
                  animation: "heat-center 1.8s ease-in-out infinite",
                }}
              />

              {/* 열기 효과 1 - 상단 */}
              <div
                style={{
                  position: "absolute",
                  top: "8px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,100,0,0.6) 0%, rgba(255,150,0,0.3) 50%, transparent 70%)",
                  animation: "heat-wave-1 1.5s ease-in-out infinite",
                }}
              />

              {/* 열기 효과 2 - 좌측 */}
              <div
                style={{
                  position: "absolute",
                  top: "20px",
                  left: "8px",
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,120,0,0.5) 0%, rgba(255,160,0,0.3) 50%, transparent 70%)",
                  animation: "heat-wave-2 1.3s ease-in-out infinite 0.2s",
                }}
              />

              {/* 열기 효과 3 - 우측 */}
              <div
                style={{
                  position: "absolute",
                  top: "20px",
                  right: "8px",
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,120,0,0.5) 0%, rgba(255,160,0,0.3) 50%, transparent 70%)",
                  animation: "heat-wave-3 1.4s ease-in-out infinite 0.4s",
                }}
              />

              {/* 열기 효과 4 - 하단 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "12px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "16px",
                  height: "16px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,140,0,0.4) 0%, rgba(255,170,0,0.2) 50%, transparent 70%)",
                  animation: "heat-wave-4 1.6s ease-in-out infinite 0.6s",
                }}
              />

              {/* 전체적인 열기 왜곡 효과 */}
              <div
                style={{
                  position: "absolute",
                  top: "0",
                  left: "0",
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(255,200,100,0.1) 0%, rgba(255,180,0,0.05) 60%, transparent 80%)",
                  animation: "heat-distortion 2.5s ease-in-out infinite",
                }}
              />

              {/* 열기 파티클들 */}
              <div
                style={{
                  position: "absolute",
                  top: "30%",
                  left: "20%",
                  width: "3px",
                  height: "3px",
                  background: "rgba(255,140,0,0.8)",
                  borderRadius: "50%",
                  animation: "heat-particle-1 1.2s ease-in-out infinite",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "40%",
                  right: "25%",
                  width: "2px",
                  height: "2px",
                  background: "rgba(255,160,0,0.7)",
                  borderRadius: "50%",
                  animation: "heat-particle-2 1.5s ease-in-out infinite 0.3s",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "60%",
                  left: "30%",
                  width: "2.5px",
                  height: "2.5px",
                  background: "rgba(255,120,0,0.9)",
                  borderRadius: "50%",
                  animation: "heat-particle-3 1.1s ease-in-out infinite 0.7s",
                }}
              />
            </div>
          )}

          {/* 수증기 빠져나가는 효과 - 건조기 특징 */}
          {isOn && (
            <div
              style={{
                position: "absolute",
                top: "0",
                left: "0",
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                overflow: "visible", // 수증기가 드럼 밖으로 나가도록
                zIndex: 2,
                pointerEvents: "none",
              }}
            >
              {/* 수증기 1 - 상단으로 올라가는 효과 */}
              <div
                style={{
                  position: "absolute",
                  top: "-10px",
                  left: "30%",
                  width: "4px",
                  height: "15px",
                  background: "linear-gradient(to top, rgba(200,220,255,0.7), transparent)",
                  borderRadius: "50%",
                  animation: "steam-rise-1 2.5s ease-out infinite",
                }}
              />

              {/* 수증기 2 */}
              <div
                style={{
                  position: "absolute",
                  top: "-8px",
                  right: "35%",
                  width: "3px",
                  height: "12px",
                  background: "linear-gradient(to top, rgba(180,210,255,0.6), transparent)",
                  borderRadius: "50%",
                  animation: "steam-rise-2 2.2s ease-out infinite 0.5s",
                }}
              />

              {/* 수증기 3 */}
              <div
                style={{
                  position: "absolute",
                  top: "-12px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "5px",
                  height: "18px",
                  background: "linear-gradient(to top, rgba(220,235,255,0.8), transparent)",
                  borderRadius: "50%",
                  animation: "steam-rise-3 3s ease-out infinite 1s",
                }}
              />

              {/* 미세한 수증기 파티클들 */}
              <div
                style={{
                  position: "absolute",
                  top: "-5px",
                  left: "25%",
                  width: "1.5px",
                  height: "1.5px",
                  background: "rgba(200,220,255,0.9)",
                  borderRadius: "50%",
                  animation: "moisture-particle-1 1.8s ease-out infinite",
                }}
              />

              <div
                style={{
                  position: "absolute",
                  top: "-3px",
                  right: "20%",
                  width: "1px",
                  height: "1px",
                  background: "rgba(180,210,255,0.8)",
                  borderRadius: "50%",
                  animation: "moisture-particle-2 2.1s ease-out infinite 0.7s",
                }}
              />

              <div
                style={{
                  position: "absolute",
                  top: "-7px",
                  left: "60%",
                  width: "2px",
                  height: "2px",
                  background: "rgba(210,230,255,0.7)",
                  borderRadius: "50%",
                  animation: "moisture-particle-3 1.6s ease-out infinite 1.2s",
                }}
              />
            </div>
          )}

          {/* 건조되는 옷들 - 건조 과정 표현 */}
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
              {/* 옷감 1 - 건조되면서 색이 옅어지는 효과 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "16px",
                  left: "10px",
                  width: "20px",
                  height: "12px",
                  background: "#dc2626",
                  borderRadius: "30%",
                  opacity: 0.9,
                  animation: "clothes-drying-1 4s ease-in-out infinite",
                  boxShadow: "0 0 3px rgba(255,255,255,0.3)", // 건조된 느낌
                }}
              />
              {/* 옷감 2 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "12px",
                  right: "15px",
                  width: "15px",
                  height: "10px",
                  background: "#1d4ed8",
                  borderRadius: "40%",
                  opacity: 0.8,
                  animation: "clothes-drying-2 4.5s ease-in-out infinite 1s",
                  boxShadow: "0 0 2px rgba(255,255,255,0.4)",
                }}
              />
              {/* 옷감 3 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "8px",
                  left: "20px",
                  width: "12px",
                  height: "8px",
                  background: "#059669",
                  borderRadius: "50%",
                  opacity: 0.7,
                  animation: "clothes-drying-3 3.5s ease-in-out infinite 0.5s",
                  boxShadow: "0 0 2px rgba(255,255,255,0.2)",
                }}
              />

              {/* 옷에서 나오는 수분 효과 */}
              <div
                style={{
                  position: "absolute",
                  bottom: "20px",
                  left: "15px",
                  width: "1px",
                  height: "8px",
                  background: "linear-gradient(to top, rgba(180,210,255,0.8), transparent)",
                  animation: "clothing-moisture-1 3s ease-out infinite",
                }}
              />

              <div
                style={{
                  position: "absolute",
                  bottom: "18px",
                  right: "20px",
                  width: "1px",
                  height: "6px",
                  background: "linear-gradient(to top, rgba(200,220,255,0.7), transparent)",
                  animation: "clothing-moisture-2 2.8s ease-out infinite 1s",
                }}
              />
            </div>
          )}
        </div>

        {/* 건조기 타입 라벨 */}
        <div
          style={{
            position: "absolute",
            bottom: "4px",
            left: "8px",
            fontSize: "4px",
            opacity: 0.5,
            color: "#666",
            background: "rgba(255,255,255,0.8)",
            padding: "1px 2px",
            borderRadius: "2px",
          }}
        >
          DRYER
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
              background: isOn ? "#f97316" : "#9ca3af", // 주황색
              animation: isOn ? "pulse 1s infinite" : "none",
            }}
          />
          <div
            style={{
              width: "3px",
              height: "3px",
              borderRadius: "50%",
              background: isOn ? "#dc2626" : "#9ca3af", // 빨간색
              animation: isOn ? "pulse 1s infinite" : "none",
              animationDelay: "0.5s",
            }}
          />
        </div>
      </div>

      {/* CSS 애니메이션 */}
      <style>{`
        @keyframes dryer-vibrate {
          0%, 100% { transform: translateX(0px); }
          25% { transform: translateX(0.3px); }
          50% { transform: translateX(-0.3px); }
          75% { transform: translateX(0.3px); }
        }

        @keyframes dryer-spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        /* 강화된 열기 효과 애니메이션 */
        @keyframes heat-center {
          0%, 100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.7;
          }
          33% {
            transform: translate(-50%, -50%) scale(1.1);
            opacity: 0.9;
          }
          66% {
            transform: translate(-50%, -50%) scale(0.9);
            opacity: 0.5;
          }
        }

        @keyframes heat-wave-1 {
          0%, 100% {
            transform: translateX(-50%) scale(1) rotate(0deg);
            opacity: 0.6;
          }
          50% {
            transform: translateX(-50%) scale(1.3) rotate(3deg);
            opacity: 0.9;
          }
        }

        @keyframes heat-wave-2 {
          0%, 100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.2) rotate(-5deg);
            opacity: 0.8;
          }
        }

        @keyframes heat-wave-3 {
          0%, 100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.2) rotate(5deg);
            opacity: 0.8;
          }
        }

        @keyframes heat-wave-4 {
          0%, 100% {
            transform: translateX(-50%) scale(1);
            opacity: 0.4;
          }
          50% {
            transform: translateX(-50%) scale(1.4);
            opacity: 0.7;
          }
        }

        @keyframes heat-distortion {
          0%, 100% {
            transform: scale(1) rotate(0deg);
            opacity: 0.1;
          }
          25% {
            transform: scale(1.05) rotate(1deg);
            opacity: 0.15;
          }
          50% {
            transform: scale(1.1) rotate(0deg);
            opacity: 0.2;
          }
          75% {
            transform: scale(1.05) rotate(-1deg);
            opacity: 0.15;
          }
        }

        @keyframes heat-particle-1 {
          0%, 100% {
            transform: scale(1) translateY(0px);
            opacity: 0.8;
          }
          50% {
            transform: scale(1.5) translateY(-2px);
            opacity: 1;
          }
        }

        @keyframes heat-particle-2 {
          0%, 100% {
            transform: scale(1) translateX(0px);
            opacity: 0.7;
          }
          50% {
            transform: scale(1.3) translateX(1px);
            opacity: 1;
          }
        }

        @keyframes heat-particle-3 {
          0%, 100% {
            transform: scale(1) translate(0px, 0px);
            opacity: 0.9;
          }
          50% {
            transform: scale(1.4) translate(-1px, -1px);
            opacity: 1;
          }
        }

        /* 수증기 상승 애니메이션 */
        @keyframes steam-rise-1 {
          0% {
            opacity: 0;
            transform: translateY(0px) scaleY(0.5);
          }
          20% {
            opacity: 0.7;
            transform: translateY(-5px) scaleY(1);
          }
          80% {
            opacity: 0.4;
            transform: translateY(-20px) scaleY(1.5);
          }
          100% {
            opacity: 0;
            transform: translateY(-30px) scaleY(2);
          }
        }

        @keyframes steam-rise-2 {
          0% {
            opacity: 0;
            transform: translateY(0px) scaleY(0.3);
          }
          25% {
            opacity: 0.6;
            transform: translateY(-6px) scaleY(0.8);
          }
          75% {
            opacity: 0.3;
            transform: translateY(-18px) scaleY(1.3);
          }
          100% {
            opacity: 0;
            transform: translateY(-25px) scaleY(1.8);
          }
        }

        @keyframes steam-rise-3 {
          0% {
            opacity: 0;
            transform: translateX(-50%) translateY(0px) scaleY(0.4);
          }
          30% {
            opacity: 0.8;
            transform: translateX(-50%) translateY(-8px) scaleY(1);
          }
          70% {
            opacity: 0.5;
            transform: translateX(-50%) translateY(-22px) scaleY(1.6);
          }
          100% {
            opacity: 0;
            transform: translateX(-50%) translateY(-35px) scaleY(2.2);
          }
        }

        /* 수증기 파티클 애니메이션 */
        @keyframes moisture-particle-1 {
          0% {
            opacity: 0;
            transform: translateY(0px) scale(1);
          }
          30% {
            opacity: 0.9;
            transform: translateY(-8px) scale(1.5);
          }
          100% {
            opacity: 0;
            transform: translateY(-20px) scale(0.5);
          }
        }

        @keyframes moisture-particle-2 {
          0% {
            opacity: 0;
            transform: translateY(0px) scale(1);
          }
          40% {
            opacity: 0.8;
            transform: translateY(-10px) scale(1.3);
          }
          100% {
            opacity: 0;
            transform: translateY(-25px) scale(0.3);
          }
        }

        @keyframes moisture-particle-3 {
          0% {
            opacity: 0;
            transform: translateY(0px) scale(1);
          }
          35% {
            opacity: 0.7;
            transform: translateY(-7px) scale(1.4);
          }
          100% {
            opacity: 0;
            transform: translateY(-18px) scale(0.4);
          }
        }

        /* 옷에서 나오는 수분 효과 */
        @keyframes clothing-moisture-1 {
          0% {
            opacity: 0;
            transform: translateY(0px) scaleY(0.5);
          }
          40% {
            opacity: 0.8;
            transform: translateY(-3px) scaleY(1);
          }
          100% {
            opacity: 0;
            transform: translateY(-12px) scaleY(1.5);
          }
        }

        @keyframes clothing-moisture-2 {
          0% {
            opacity: 0;
            transform: translateY(0px) scaleY(0.3);
          }
          50% {
            opacity: 0.7;
            transform: translateY(-4px) scaleY(0.8);
          }
          100% {
            opacity: 0;
            transform: translateY(-10px) scaleY(1.2);
          }
        }

        /* 건조되는 옷감 애니메이션 - 텀블링 + 건조 효과 */
        @keyframes clothes-drying-1 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
            filter: brightness(1) saturate(1);
          }
          25% {
            transform: translateX(4px) translateY(-2px) rotate(10deg) scale(0.9);
            filter: brightness(1.1) saturate(0.9);
          }
          50% {
            transform: translateX(8px) translateY(-4px) rotate(-5deg) scale(1.1);
            filter: brightness(1.2) saturate(0.8); // 건조되면서 밝아짐
          }
          75% {
            transform: translateX(6px) translateY(-6px) rotate(15deg) scale(0.8);
            filter: brightness(1.15) saturate(0.85);
          }
        }

        @keyframes clothes-drying-2 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
            filter: brightness(1) saturate(1);
          }
          30% {
            transform: translateX(-3px) translateY(-3px) rotate(-15deg) scale(1.1);
            filter: brightness(1.1) saturate(0.9);
          }
          60% {
            transform: translateX(-6px) translateY(-5px) rotate(8deg) scale(0.9);
            filter: brightness(1.25) saturate(0.75);
          }
          90% {
            transform: translateX(-4px) translateY(-7px) rotate(-3deg) scale(0.8);
            filter: brightness(1.2) saturate(0.8);
          }
        }

        @keyframes clothes-drying-3 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
            filter: brightness(1) saturate(1);
          }
          20% {
            transform: translateX(2px) translateY(-1px) rotate(8deg) scale(0.9);
            filter: brightness(1.05) saturate(0.95);
          }
          40% {
            transform: translateX(5px) translateY(-3px) rotate(-12deg) scale(1.2);
            filter: brightness(1.3) saturate(0.7); // 가장 건조됨
          }
          60% {
            transform: translateX(3px) translateY(-5px) rotate(18deg) scale(0.7);
            filter: brightness(1.25) saturate(0.75);
          }
          80% {
            transform: translateX(1px) translateY(-4px) rotate(-5deg) scale(1.0);
            filter: brightness(1.15) saturate(0.85);
          }
        }

        /* 옷감의 부드러운 텀블링 애니메이션 */
        @keyframes clothes-tumble-1 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
          }
          25% {
            transform: translateX(4px) translateY(-2px) rotate(10deg) scale(0.9);
          }
          50% {
            transform: translateX(8px) translateY(-4px) rotate(-5deg) scale(1.1);
          }
          75% {
            transform: translateX(6px) translateY(-6px) rotate(15deg) scale(0.8);
          }
        }

        @keyframes clothes-tumble-2 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
          }
          30% {
            transform: translateX(-3px) translateY(-3px) rotate(-15deg) scale(1.1);
          }
          60% {
            transform: translateX(-6px) translateY(-5px) rotate(8deg) scale(0.9);
          }
          90% {
            transform: translateX(-4px) translateY(-7px) rotate(-3deg) scale(0.8);
          }
        }

        @keyframes clothes-tumble-3 {
          0%, 100% {
            transform: translateX(0px) translateY(0px) rotate(0deg) scale(1);
          }
          20% {
            transform: translateX(2px) translateY(-1px) rotate(8deg) scale(0.9);
          }
          40% {
            transform: translateX(5px) translateY(-3px) rotate(-12deg) scale(1.2);
          }
          60% {
            transform: translateX(3px) translateY(-5px) rotate(18deg) scale(0.7);
          }
          80% {
            transform: translateX(1px) translateY(-4px) rotate(-5deg) scale(1.0);
          }
        }
      `}</style>
    </div>
  );
}