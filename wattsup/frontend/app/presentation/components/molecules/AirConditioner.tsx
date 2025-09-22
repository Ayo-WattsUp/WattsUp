import React from "react";
import "./AirConditioner.css";

interface AirConditionerProps {
  isOn: boolean;
  onToggle: () => void;
}

export function AirConditioner({ isOn, onToggle }: AirConditionerProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        position: "relative",
        paddingLeft: "10px",
        paddingTop: "5px",
      }}
    >
      {/* 에어컨 본체 */}
      <div style={{ position: "relative", width: "100%", height: "95%" }}>
        <div
          onClick={onToggle}
          style={{
            width: "80%",
            height: "100%",
            background: "linear-gradient(135deg, #ffffff, #f8fafc)",
            borderRadius: "12px",
            boxShadow:
              "0 4px 16px rgba(0,0,0,0.15), inset 0 1px 4px rgba(255,255,255,0.8)",
            position: "relative",
            border: "1px solid #e2e8f0",
            cursor: "pointer",
            transition: "all 0.3s ease",
          }}
        >
          {/* 상단 디스플레이 패널 */}
          <div
            style={{
              position: "absolute",
              top: "6px",
              left: "8px",
              right: "8px",
              height: "12px",
              background: "linear-gradient(90deg, #1e293b, #334155)",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              paddingLeft: "6px",
              paddingRight: "4px",
            }}
          >
            {/* Status LED */}
            <div
              style={{
                width: "4px",
                height: "4px",
                borderRadius: "50%",
                backgroundColor: isOn ? "#10b981" : "#ef4444",
                marginRight: "4px",
                animation: isOn ? "pulse 2s infinite" : "none",
              }}
            />

            {/* Temperature Display */}
            <div
              style={{
                fontSize: "6px",
                color: isOn ? "#10b981" : "#64748b",
                fontWeight: "bold",
                fontFamily: "monospace",
              }}
            >
              {isOn ? "22°C" : "OFF"}
            </div>

            {/* 브랜드 로고 */}
            <div
              style={{
                marginLeft: "auto",
                fontSize: "5px",
                color: "#ffffffff",
                fontWeight: "bold",
              }}
            >
              SAMSUNG
            </div>
          </div>

          {/* 에어 플로우 벤트 */}
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              left: "8px",
              right: "8px",
              height: "18px",
              background: "linear-gradient(90deg, #f1f5f9, #e2e8f0)",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "inset 0 1px 3px rgba(0,0,0,0.1)",
            }}
          >
            {/* 벤트 슬랫 */}
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                style={{
                  width: "2px",
                  height: "10px",
                  backgroundColor: isOn ? "#3b82f6" : "#94a3b8",
                  margin: "0 1px",
                  borderRadius: "1px",
                  opacity: 0.7,
                  animation: isOn
                    ? `ventFlow ${0.5 + i * 0.1}s ease-in-out infinite`
                    : "none",
                }}
              />
            ))}
          </div>

          {/* Simple Paper Strip - Wind Indicator - 영역 밖으로 확장 */}
          <div
            style={{
              position: "absolute",
              bottom: "0",
              left: "50%",
              transform: "translateX(-50%)",
              height: "0",
              overflow: "visible",
              pointerEvents: "none",
              zIndex: 10,
            }}
          >
            <div
              style={{
                width: "16px",
                height: "40px", // 더 길게 만들어 영역 밖으로 나가도록
                backgroundColor: "white",
                borderRadius: "2px 2px 0 0",
                boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                top: "0px", // 에어컨 바닥부터 시작
                position: "relative",
                transformOrigin: "top center",
                opacity: isOn ? 0.9 : 0.5,
                animation: isOn ? "paperWave 2s ease-in-out infinite" : "none",
              }}
            >
              {/* Paper texture lines */}
              <div
                style={{
                  position: "absolute",
                  top: "4px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "8px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "12px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "16px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "20px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "24px",
                  left: "0",
                  right: "0",
                  height: "1px",
                  backgroundColor: "#e5e7eb",
                  opacity: 0.5,
                }}
              />
            </div>
          </div>

          {/* Subtle Cool Air Effect at Bottom */}
          {isOn && (
            <div
              style={{
                position: "absolute",
                bottom: "0",
                left: "12px",
                right: "12px",
                height: "24px",
                background:
                  "linear-gradient(to top, rgba(165, 243, 252, 0.3), transparent)",
                opacity: 0.3,
                animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                borderRadius: "0 0 8px 8px",
              }}
            />
          )}
        </div>
      </div>

      {/* CSS 애니메이션을 inline으로 추가 */}
      <style jsx>{`
        @keyframes paperWave {
          0% {
            transform: rotateZ(0deg) skewX(0deg);
          }
          25% {
            transform: rotateZ(8deg) skewX(3deg);
          }
          50% {
            transform: rotateZ(-5deg) skewX(-2deg);
          }
          75% {
            transform: rotateZ(12deg) skewX(4deg);
          }
          100% {
            transform: rotateZ(0deg) skewX(0deg);
          }
        }

        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes pinwheelSpin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
