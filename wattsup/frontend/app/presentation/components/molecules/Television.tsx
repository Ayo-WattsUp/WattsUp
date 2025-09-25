// import React from "react";

interface TelevisionProps {
  isOn: boolean;
  onToggle: () => void;
}

export function Television({ isOn, onToggle }: TelevisionProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Container with Perspective */}
      <div
        style={{
          position: "relative",
          perspective: "900px",
          width: "160px",
          height: "230px",
          transform: "scale(0.9)",
          transformOrigin: "center center",
        }}
      >
        {/* Right Vase - 더 우측으로 이동 */}
        <div
          style={{
            position: "absolute",
            width: "12px",
            right: "5px", // 15px에서 5px로 변경
            top: "140px",
            zIndex: 10,
          }}
        >
          <div style={{ position: "relative" }}>
            {/* Vase Body */}
            <div
              style={{
                borderRadius: "50%",
                position: "relative",
                overflow: "hidden",
                backgroundColor: "#fa8e07",
                width: "12px",
                height: "12px",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: "0",
                  top: "0",
                  width: "5px",
                  height: "100%",
                  backgroundColor: "rgba(0,0,0,0.1)",
                }}
              />
            </div>
            <div
              style={{
                backgroundColor: "#fa8e08",
                width: "5px",
                height: "7px",
                marginTop: "-1px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            />
            <div
              style={{
                backgroundColor: "#ee6b10",
                height: "2px",
                width: "7px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            />

            {/* Flower */}
            <div
              style={{
                position: "absolute",
                top: "0",
                left: "0",
                right: "0",
                height: "15px",
                transform: "translateY(-100%)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  bottom: "0",
                  transform: "translateX(-50%)",
                  width: "1px",
                  height: "9px",
                  backgroundColor: "#0084d3",
                }}
              />
              {[
                { left: "2px", bottom: "1px" },
                { left: "7px", bottom: "4px", transform: "scale(-1,1)" },
                { left: "2px", bottom: "6px" },
                { left: "7px", bottom: "8px", transform: "scale(-1,1)" },
              ].map((petal, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    overflow: "hidden",
                    width: "4px",
                    height: "4px",
                    backgroundColor: "#0796da",
                    borderRadius: "0 4px 0 4px",
                    left: petal.left,
                    bottom: petal.bottom,
                    transform: petal.transform || "none",
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Left Vase - 더 좌측으로 이동 */}
        <div
          style={{
            position: "absolute",
            width: "12px",
            left: "5px", // 15px에서 5px로 변경
            top: "140px",
            perspective: "120px",
            zIndex: 10,
          }}
        >
          <div style={{ position: "relative" }}>
            <div
              style={{
                backgroundColor: "#ee6b10",
                width: "11px",
                height: "2px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            />
            <div
              style={{
                borderRadius: "50%",
                backgroundColor: "#fa8e07",
                width: "12px",
                height: "12px",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: "0",
                  top: "0",
                  width: "5px",
                  height: "100%",
                  backgroundColor: "rgba(0,0,0,0.1)",
                  borderRadius: "0 50% 50% 0",
                }}
              />
            </div>
            <div
              style={{
                backgroundColor: "#fa8e08",
                width: "5px",
                height: "7px",
                marginTop: "-1px",
                marginLeft: "auto",
                marginRight: "auto",
              }}
            />

            {/* Left Vase Flower */}
            <div
              style={{
                position: "absolute",
                top: "0",
                left: "0",
                right: "0",
                height: "30px",
                transform: "translateY(-100%)",
              }}
            >
              {/* Main stem */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  bottom: "0",
                  transform: "translateX(-50%)",
                  width: "1px",
                  height: "20px",
                  backgroundColor: "#0084d3",
                }}
              />
              {/* Branch stems */}
              <div
                style={{
                  position: "absolute",
                  left: "4px",
                  bottom: "8px",
                  width: "1px",
                  height: "12px",
                  backgroundColor: "#0084d3",
                  transform: "rotate(30deg)",
                  transformOrigin: "bottom",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  right: "4px",
                  bottom: "8px",
                  width: "1px",
                  height: "12px",
                  backgroundColor: "#0084d3",
                  transform: "rotate(-30deg)",
                  transformOrigin: "bottom",
                }}
              />
              {[
                { left: "1px", bottom: "18px" },
                { left: "8px", bottom: "18px" },
                { left: "4px", bottom: "25px" },
              ].map((petal, i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    width: "8px",
                    height: "8px",
                    backgroundColor: "#0796da",
                    borderRadius: "0 8px 0 8px",
                    left: petal.left,
                    bottom: petal.bottom,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* TV */}
        <div
          style={{
            position: "relative",
            margin: "0 auto",
            width: "120px",
            height: "48px",
            top: "10px",
          }}
        >
          {/* TV Screen */}
          <div
            onClick={onToggle}
            style={{
              position: "absolute",
              top: "50px",
              left: "0",
              right: "0",
              border: "3px solid #0f3f6d",
              height: "75px",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                position: "absolute",
                overflow: "hidden",
                transition: "all 0.5s",
                backgroundColor: isOn ? "#048fd4" : "#2d3748",
                left: "3px",
                top: "3px",
                right: "3px",
                bottom: "3px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
              }}
            >
              {isOn ? (
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    background: "black",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  {/* Pacman Game Screen */}
                  <div
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: "2px",
                      right: "2px",
                      fontSize: "6px",
                      color: "yellow",
                      fontWeight: "bold",
                      fontFamily: "monospace",
                    }}
                  >
                    PACMAN
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      bottom: "2px",
                      left: "2px",
                      fontSize: "4px",
                      color: "white",
                      fontFamily: "monospace",
                    }}
                  >
                    Score: 1240
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      bottom: "2px",
                      right: "2px",
                      fontSize: "4px",
                      color: "white",
                      fontFamily: "monospace",
                    }}
                  >
                    Lives: ●●●
                  </div>

                  {/* Game maze background pattern */}
                  <div
                    style={{
                      position: "absolute",
                      top: "12px",
                      left: "6px",
                      right: "6px",
                      bottom: "12px",
                      background: `
                        radial-gradient(circle at 15% 25%, blue 1px, transparent 1px),
                        radial-gradient(circle at 35% 25%, blue 1px, transparent 1px),
                        radial-gradient(circle at 55% 25%, blue 1px, transparent 1px),
                        radial-gradient(circle at 75% 25%, blue 1px, transparent 1px),
                        radial-gradient(circle at 15% 45%, blue 1px, transparent 1px),
                        radial-gradient(circle at 85% 45%, blue 1px, transparent 1px),
                        radial-gradient(circle at 15% 65%, blue 1px, transparent 1px),
                        radial-gradient(circle at 35% 65%, blue 1px, transparent 1px),
                        radial-gradient(circle at 55% 65%, blue 1px, transparent 1px),
                        radial-gradient(circle at 75% 65%, blue 1px, transparent 1px)
                      `,
                      backgroundSize: "100% 100%",
                    }}
                  />

                  {/* Pacman character - 자동 이동 */}
                  <div
                    style={{
                      position: "absolute",
                      top: "30px",
                      left: "25px",
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "yellow",
                      animation: "pacmanChomp 0.5s infinite, pacmanMove 4s linear infinite",
                    }}
                  />

                  {/* Ghost 1 - Red - 자동 이동 */}
                  <div
                    style={{
                      position: "absolute",
                      top: "25px",
                      right: "20px",
                      width: "6px",
                      height: "6px",
                      borderRadius: "3px 3px 0 0",
                      background: "red",
                      animation: "ghostFloat 1s ease-in-out infinite, redGhostMove 5s linear infinite",
                    }}
                  />

                  {/* Ghost 2 - Pink - 자동 이동 */}
                  <div
                    style={{
                      position: "absolute",
                      top: "45px",
                      left: "40px",
                      width: "6px",
                      height: "6px",
                      borderRadius: "3px 3px 0 0",
                      background: "pink",
                      animation: "ghostFloat 1s ease-in-out infinite 0.5s, pinkGhostMove 3.5s linear infinite",
                    }}
                  />

                  {/* Ghost 3 - Blue - 추가 유령 */}
                  <div
                    style={{
                      position: "absolute",
                      top: "35px",
                      left: "15px",
                      width: "6px",
                      height: "6px",
                      borderRadius: "3px 3px 0 0",
                      background: "cyan",
                      animation: "ghostFloat 1s ease-in-out infinite 1s, blueGhostMove 4.5s linear infinite",
                    }}
                  />

                  {/* Game border walls */}
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      left: "4px",
                      right: "4px",
                      height: "1px",
                      background: "blue",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "10px",
                      left: "4px",
                      right: "4px",
                      height: "1px",
                      background: "blue",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      left: "4px",
                      width: "1px",
                      height: "calc(100% - 20px)",
                      background: "blue",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "4px",
                      width: "1px",
                      height: "calc(100% - 20px)",
                      background: "blue",
                    }}
                  />
                </div>
              ) : (
                <div style={{ color: "#9ca3af" }}>📺 OFF</div>
              )}

              {/* TV Light Effects - 켜지는 순간만 표시 */}
              <div
                style={{
                  position: "absolute",
                  background:
                    "linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)",
                  width: "60px",
                  height: "300px",
                  transform: "rotate(35deg)",
                  right: "107px",
                  top: "-50px",
                  opacity: isOn ? 0 : 1,
                  animation: isOn ? "lightFadeOut 1s ease-out" : "none",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  background:
                    "linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)",
                  width: "8px",
                  height: "300px",
                  transform: "rotate(35deg)",
                  right: "83px",
                  top: "-50px",
                  opacity: isOn ? 0 : 1,
                  animation: isOn ? "lightFadeOut 1s ease-out" : "none",
                }}
              />
            </div>
          </div>
        </div>

        {/* Desk */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            width: "135px",
            bottom: "0px",
          }}
        >
          {/* Desk Frame */}
          <div
            style={{
              position: "relative",
              width: "100%",
              borderTop: "5px solid #013461",
              height: "72px",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "0",
                backgroundColor: "#013461",
                width: "6px",
                height: "100%",
                left: "15px",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: "0",
                backgroundColor: "#013461",
                width: "6px",
                height: "100%",
                right: "15px",
              }}
            />

            {/* Inner Frame */}
            <div
              style={{
                position: "absolute",
                backgroundColor: "#00b9fa",
                left: "21px",
                width: "93px",
                height: "54px",
                borderBottom: "6px solid #066dba",
                top: "12px",
              }}
            />

            {/* Bookshelf Area */}
            <div
              style={{
                position: "absolute",
                height: "48px",
                left: "21px",
                bottom: "0px",
                width: "93px",
              }}
            >
              {/* First Shelf */}
              <div
                style={{
                  position: "relative",
                  backgroundColor: "#022e5d",
                  height: "22px",
                  width: "100%",
                }}
              >
                {/* Books */}
                <div
                  style={{
                    position: "absolute",
                    right: "8px",
                    bottom: "0",
                    width: "24px",
                  }}
                >
                  {[
                    { color: "#7bcdf3", width: "70%" },
                    { color: "#5db7e9", width: "70%" },
                    { color: "#008cd7", width: "100%" },
                    { color: "#0362b4", width: "90%" },
                  ].map((book, i) => (
                    <div
                      key={i}
                      style={{
                        display: "block",
                        backgroundColor: book.color,
                        width: book.width,
                        height: "3px",
                        marginLeft: "auto",
                      }}
                    />
                  ))}
                </div>

                {/* More Books */}
                <div
                  style={{
                    position: "absolute",
                    left: "6px",
                    bottom: "0",
                    height: "18px",
                    direction: "rtl",
                  }}
                >
                  {[
                    { color: "#046bba", width: "3px" },
                    { color: "#7bcdf3", width: "4px", height: "70%" },
                    { color: "#5db7e9", width: "4px", height: "70%" },
                    { color: "#049be0", width: "4px" },
                  ].map((book, i) => (
                    <div
                      key={i}
                      style={{
                        display: "inline-block",
                        backgroundColor: book.color,
                        width: book.width,
                        height: book.height || "100%",
                        marginRight: "-1px",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Second Shelf */}
              <div
                style={{
                  position: "relative",
                  backgroundColor: "#022e5d",
                  height: "22px",
                  width: "100%",
                  marginTop: "4px",
                }}
              >
                {/* Ball */}
                <div
                  style={{
                    position: "absolute",
                    bottom: "0",
                    borderRadius: "50%",
                    width: "15px",
                    height: "15px",
                    backgroundColor: "#03ade8",
                    right: "20px",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      bottom: "0",
                      left: "0",
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      transform: "rotate(-45deg)",
                      boxShadow: "inset 6px 0px 0px rgba(0,0,0,0.1)",
                    }}
                  />
                </div>

                {/* More Books */}
                <div
                  style={{
                    position: "absolute",
                    left: "3px",
                    bottom: "0",
                    height: "18px",
                    width: "30px",
                    direction: "rtl",
                  }}
                >
                  {[
                    { color: "#65b8ea", width: "4px", height: "70%" },
                    { color: "#018bd6", width: "5px", height: "100%" },
                  ].map((book, i) => (
                    <div
                      key={i}
                      style={{
                        display: "inline-block",
                        backgroundColor: book.color,
                        width: book.width,
                        height: book.height || "100%",
                        marginRight: "-1px",
                      }}
                    />
                  ))}
                  <div
                    style={{
                      position: "absolute",
                      left: "1px",
                      bottom: "0",
                      backgroundColor: "#0456aa",
                      width: "calc(100% - 9px)",
                      height: "4px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      left: "1px",
                      bottom: "4px",
                      backgroundColor: "#61bbed",
                      width: "calc(100% - 9px)",
                      height: "4px",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CSS 애니메이션을 inline으로 추가 */}
      <style>{`
        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes pacmanChomp {
          0% {
            clip-path: circle(50% at 50% 50%);
          }
          25% {
            clip-path: polygon(100% 0%, 60% 50%, 100% 100%, 0% 100%, 0% 0%);
          }
          50% {
            clip-path: polygon(100% 0%, 80% 50%, 100% 100%, 0% 100%, 0% 0%);
          }
          75% {
            clip-path: polygon(100% 0%, 60% 50%, 100% 100%, 0% 100%, 0% 0%);
          }
          100% {
            clip-path: circle(50% at 50% 50%);
          }
        }

        @keyframes lightFadeOut {
          0% {
            opacity: 1;
          }
          100% {
            opacity: 0;
          }
        }

        @keyframes ghostFloat {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-1px);
          }
        }

        /* 팩맨 이동 애니메이션 - 방향에 따른 회전 포함 */
        @keyframes pacmanMove {
          0% {
            left: 5px;
            top: 30px;
            transform: rotate(0deg); /* 오른쪽으로 이동 */
          }
          25% {
            left: 50px;
            top: 30px;
            transform: rotate(90deg); /* 아래로 이동 */
          }
          50% {
            left: 50px;
            top: 50px;
            transform: rotate(180deg); /* 왼쪽으로 이동 */
          }
          75% {
            left: 20px;
            top: 50px;
            transform: rotate(270deg); /* 위로 이동 */
          }
          100% {
            left: 5px;
            top: 30px;
            transform: rotate(360deg); /* 다시 오른쪽 */
          }
        }

        /* 빨간 유령 이동 */
        @keyframes redGhostMove {
          0% {
            right: 5px;
            top: 25px;
          }
          30% {
            right: 40px;
            top: 25px;
          }
          60% {
            right: 40px;
            top: 45px;
          }
          80% {
            right: 15px;
            top: 45px;
          }
          100% {
            right: 5px;
            top: 25px;
          }
        }

        /* 핑크 유령 이동 */
        @keyframes pinkGhostMove {
          0% {
            left: 40px;
            top: 45px;
          }
          25% {
            left: 15px;
            top: 45px;
          }
          50% {
            left: 15px;
            top: 25px;
          }
          75% {
            left: 35px;
            top: 25px;
          }
          100% {
            left: 40px;
            top: 45px;
          }
        }

        /* 파란 유령 이동 */
        @keyframes blueGhostMove {
          0% {
            left: 15px;
            top: 35px;
          }
          20% {
            left: 30px;
            top: 35px;
          }
          40% {
            left: 30px;
            top: 50px;
          }
          60% {
            left: 45px;
            top: 50px;
          }
          80% {
            left: 45px;
            top: 25px;
          }
          100% {
            left: 15px;
            top: 35px;
          }
        }
      `}</style>
    </div>
  );
}
