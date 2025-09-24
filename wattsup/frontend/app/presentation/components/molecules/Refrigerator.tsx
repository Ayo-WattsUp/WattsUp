import { useCallback } from "react";

interface RefrigeratorProps {
  isOn: boolean;
  onToggle: () => void;
}

export function Refrigerator({ isOn, onToggle }: RefrigeratorProps) {
  // 냉장고가 꺼지면 자동으로 냉동실 문이 열림
  const freezerDoorOpen = !isOn;
  const showWaterEffects = !isOn;

  const handleDoorClick = useCallback(() => {
    onToggle();
  }, [onToggle]);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-end",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "85%",
          height: "100%",
          perspective: "1000px",
        }}
      >
        {/* RT50T603HS8 소형 냉장고 바디 */}
        <div
          style={{
            width: "100%",
            height: "100%",
            background:
              "linear-gradient(135deg, #ffffff 0%, #f8f9fa 50%, #f1f3f4 100%)",
            borderRadius: "8px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.2)",
            position: "relative",
            overflow: "visible",
            border: "2px solid #e5e7eb",
          }}
        >
          {/* 냉장고 내부 - 항상 보이는 배경 */}
          <div
            style={{
              position: "absolute",
              top: "4px",
              left: "4px",
              right: "4px",
              bottom: "8px",
              backgroundColor: "#ffffff",
              borderRadius: "4px",
              overflow: "hidden",
            }}
          >
            {/* 냉동실 내부 */}
            <div
              style={{
                position: "absolute",
                top: "0",
                left: "0",
                right: "0",
                height: "80px",
                background: "#e3f2fd",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "6px",
                color: "#1976d2",
                overflow: "visible",
              }}
            >
              {/* 큰 팝시클 - 냉동실 전체 크기에 맞춰서 */}
              {showWaterEffects && (
                <div
                  style={{
                    position: "absolute",
                    top: "5px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: "100px",
                    height: "75px",
                  }}
                >
                  {/* SVG 팝시클 */}
                  <svg
                    viewBox="0 0 500 500"
                    style={{
                      width: "100%",
                      height: "100%",
                      overflow: "visible",
                    }}
                  >
                    {/* 팝시클 스틱 */}
                    <path
                      d="M152.8,390.2c-10.7,17.3-21.3,34.7-21.3,34.7s-14.7,16,0,24c11.6,6.3,20-8,20-8l26.7-44 C178.2,396.8,161.9,375.4,152.8,390.2z"
                      fill="#F4D5A3"
                    />
                    <path
                      d="M160.8,370.5l-37.6,59.7c0,0-8.5,12,4.2,18.7s22.6-6.7,22.6-6.7l36.2-57 C186.2,385.2,179.1,366.5,160.8,370.5z"
                      fill="#D9B580"
                    />

                    {/* 팝시클 본체 - 흰색 */}
                    <path
                      id="white-part"
                      d="M176.5,253.8l-30.3,49.7c0,0-10.7,18.7-2.7,32c-1.3,4-10.7,22.7,6.7,38.7 c6.7,1.3,21.3,5.3,26.7,13.3c5.3,8,20,8.7,29.3,6c4-4,10.7-4,17.3-1.3c8,2.7,12-0.7,21.3-15.3c9.3-14.7,42.7-65.3,42.7-65.3 L176.5,253.8z"
                      fill="#E6E7E8"
                      style={{ animation: "melt-white 3.8s ease infinite" }}
                    />

                    {/* 팝시클 본체 - 파란색 */}
                    <path
                      id="blue-part"
                      d="M218.2,184.8l-45.3,73.3c0,0,9.3,16,6.7,21.3s-14.7,24,5.3,34.7c12,2.7,19.3-8.9,32,9.3 c10.7,15.3,30.7,18.7,48-2.7c6.7,0,14.3,3.7,19.7-3c5.3-6.7,46.7-70.3,46.7-70.3L218.2,184.8z"
                      fill="#18A3D7"
                      style={{ animation: "melt-blue 3.8s ease infinite" }}
                    />

                    {/* 팝시클 본체 - 빨간색 */}
                    <path
                      id="red-part"
                      d="M356.5,208.5c13.3-22.7,20-36,20-60c0-17.3,7-31.7,13.7-45c25.3-37.3-16-54.7-16-54.7 c-34.7-17.3-37.3-1.3-57.3,25.3c-12,16-18.4,19.8-36,29.3c-27.4,14.9-62.7,80-62.7,80s13.3,10.7,9.3,18.7s2.7,25.3,12,28 c9.3,2.7,26.7,6.7,29.3,16c2.7,9.3,6.7,13.3,28,13.3c8-1.3,21.7-6.7,29.7-2.7L356.5,208.5z"
                      fill="#D83137"
                      style={{ animation: "melt-red 3.8s ease infinite" }}
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* 냉장실 내부 */}
            <div
              style={{
                position: "absolute",
                bottom: "0",
                left: "0",
                right: "0",
                height: "100px",
                background: "#f3f4f6",
              }}
            ></div>
          </div>

          {/* 상단 냉동실 문 */}
          <div
            onClick={handleDoorClick}
            style={{
              position: "absolute",
              top: "4px",
              left: "4px",
              right: "4px",
              height: "80px",
              background: "linear-gradient(135deg, #f8f9fa, #e9ecef)",
              borderRadius: "4px 4px 0 0",
              border: "1px solid #d1d5db",
              borderBottom: "none",
              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
              transformOrigin: "left center",
              transition: "all 0.5s ease",
              transform: freezerDoorOpen ? "rotateY(-120deg)" : "rotateY(0deg)",
              cursor: "pointer",
              zIndex: 10,
            }}
          >
            {/* 냉동실 세로 손잡이 */}
            <div
              style={{
                position: "absolute",
                right: "3px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "4px",
                height: "40px",
                background: "linear-gradient(to bottom, #9ca3af, #6b7280)",
                borderRadius: "2px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
              }}
            />

            {/* 문 표면 디테일 */}
            <div
              style={{
                position: "absolute",
                inset: "2px",
                border: "1px solid #e5e7eb",
                borderRadius: "3px 3px 0 0",
                background:
                  "linear-gradient(to bottom right, rgba(255,255,255,0.3), transparent)",
              }}
            />
          </div>

          {/* 하단 냉장실 문 */}
          <div
            onClick={handleDoorClick}
            style={{
              position: "absolute",
              top: "84px",
              left: "4px",
              right: "4px",
              bottom: "8px",
              background: "linear-gradient(135deg, #f8f9fa, #e9ecef)",
              borderRadius: "0 0 4px 4px",
              border: "1px solid #d1d5db",
              borderTop: "none",
              boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
              transformOrigin: "bottom center",
              transition: "all 0.5s ease",
              transform: "rotateX(0deg)",
              cursor: "pointer",
              zIndex: 10,
            }}
          >
            {/* 냉장실 세로 손잡이 */}
            <div
              style={{
                position: "absolute",
                right: "3px",
                top: "50%",
                transform: "translateY(-50%)",
                width: "4px",
                height: "50px",
                background: "linear-gradient(to bottom, #9ca3af, #6b7280)",
                borderRadius: "2px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
              }}
            />

            {/* 문 표면 디테일 */}
            <div
              style={{
                position: "absolute",
                inset: "2px",
                border: "1px solid #e5e7eb",
                borderRadius: "0 0 3px 3px",
                background:
                  "linear-gradient(to bottom right, rgba(255,255,255,0.3), transparent)",
              }}
            />
          </div>

          {/* LED 상태 표시등 */}
          <div
            style={{
              position: "absolute",
              top: "5px",
              right: "8px",
              width: "3px",
              height: "3px",
              borderRadius: "50%",
              backgroundColor: isOn ? "#10b981" : "#ef4444",
              boxShadow: isOn ? "0 0 4px #10b981" : "0 0 4px #ef4444",
              animation: isOn ? "none" : "blink 1s infinite",
            }}
          />

          {/* 하단 그릴 */}
          <div
            style={{
              position: "absolute",
              bottom: "0",
              left: "0",
              right: "0",
              height: "8px",
              background: "linear-gradient(to bottom, #374151, #1f2937)",
              borderRadius: "0 0 6px 6px",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "2px",
                left: "6px",
                right: "6px",
                height: "1px",
                background:
                  "repeating-linear-gradient(to right, transparent 0px, transparent 2px, #6b7280 3px, #6b7280 4px)",
                opacity: 0.6,
              }}
            />
          </div>
        </div>
      </div>

      {/* CSS 애니메이션을 inline으로 추가 */}
      <style>{`
        @keyframes drop-fall {
          0% { transform: translateY(0px); opacity: 1; }
          100% { transform: translateY(40px); opacity: 0; }
        }

        @keyframes blink {
          0%, 50% { opacity: 1; }
          51%, 100% { opacity: 0.3; }
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        /* 팝시클 녹는 애니메이션 - 원본과 동일 */
        @keyframes melt-red {
          0% {
            d: path("M356.5,208.5c13.3-22.7,20-36,20-60c0-17.3,7-31.7,13.7-45c25.3-37.3-16-54.7-16-54.7 c-34.7-17.3-37.3-1.3-57.3,25.3c-12,16-18.4,19.8-36,29.3c-27.4,14.9-62.7,80-62.7,80s13.3,10.7,9.3,18.7s2.7,25.3,12,28 c9.3,2.7,26.7,6.7,29.3,16c2.7,9.3,6.7,13.3,28,13.3c8-1.3,21.7-6.7,29.7-2.7L356.5,208.5z");
          }
          100% {
            d: path("M352.9,216.5c13.3-22.7,24-44,24-68c0-17.3,7-31.7,13.7-45c25.3-37.3-16-54.7-16-54.7 c-34.7-17.3-37.3-1.3-57.3,25.3c-12,16-18.4,19.8-36,29.3c-27.4,14.9-62.7,80-62.7,80s13.3,10.7,9.3,18.7s2.7,25.3,12,28 c9.3,2.7,23.1,8.5,29.3,16c41.3,50,17,86.7,31,86c10-0.7,5-37.3,23.3-66L352.9,216.5z");
          }
        }

        @keyframes melt-blue {
          0% {
            d: path("M218.2,184.8l-45.3,73.3c0,0,9.3,16,6.7,21.3s-14.7,24,5.3,34.7c12,2.7,19.3-8.9,32,9.3 c10.7,15.3,30.7,18.7,48-2.7c6.7,0,14.3,3.7,19.7-3c5.3-6.7,46.7-70.3,46.7-70.3L218.2,184.8z");
          }
          100% {
            d: path("M218.5,184.8l-45.3,73.3c0,0,9.3,16,6.7,21.3s-14.7,24,5.3,34.7c12,2.7,16.2-4.4,38.7,0 c49.3,14,31.6,73.3,44.7,73.3c9.6,0,3-50.3,16.3-69.7c4.8-7,46.7-70.3,46.7-70.3L218.5,184.8z");
          }
        }

        @keyframes melt-white {
          0% {
            d: path("M176.5,253.8l-30.3,49.7c0,0-10.7,18.7-2.7,32c-1.3,4-10.7,22.7,6.7,38.7 c6.7,1.3,21.3,5.3,26.7,13.3c5.3,8,20,8.7,29.3,6c4-4,10.7-4,17.3-1.3c8,2.7,12-0.7,21.3-15.3c9.3-14.7,42.7-65.3,42.7-65.3 L176.5,253.8z");
          }
          100% {
            d: path("M176.9,253.8l-30.3,49.7c0,0-10.7,18.7-2.7,32c-1.3,4-10.7,22.7,6.7,38.7 c6.7,1.3,22.3,2.7,26.7,13.3c7.4,18.1,19.8,20.6,25.6,12c30.7-45.3,16.7,44.3,25.7,44.3c13.6,0-1-41.7,15-65 c9.8-14.3,44.4-67.3,44.4-67.3L176.9,253.8z");
          }
        }


      `}</style>
    </div>
  );
}
