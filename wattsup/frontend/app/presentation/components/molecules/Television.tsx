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
        {/* Right Vase */}
        <div
          style={{
            position: "absolute",
            width: "12px",
            right: "15px",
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

        {/* Left Vase */}
        <div
          style={{
            position: "absolute",
            width: "12px",
            left: "15px",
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
                <div style={{ animation: "pulse 2s infinite" }}>📺 ON AIR</div>
              ) : (
                <div style={{ color: "#9ca3af" }}>📺 OFF</div>
              )}

              {/* TV Light Effects */}
              {isOn && (
                <>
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
                    }}
                  />
                </>
              )}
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
      `}</style>
    </div>
  );
}
