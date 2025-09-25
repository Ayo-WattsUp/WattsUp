import { useState, useEffect } from "react";

interface HamsterWheelProps {
  averageHours: number;
}

export default function HamsterWheel({ averageHours }: HamsterWheelProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [isAnimationComplete, setIsAnimationComplete] = useState(false);

  useEffect(() => {
    const duration = 3000; // 3초 동안 카운팅
    const interval = 50; // 50ms마다 업데이트
    const increment = averageHours / (duration / interval);

    const timer = setInterval(() => {
      setCurrentTime((prev) => {
        const newTime = prev + increment;
        if (newTime >= averageHours) {
          setIsAnimationComplete(true);
          clearInterval(timer);
          return averageHours;
        }
        return newTime;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [averageHours]);

  return (
    <>
      <style>{`
        @keyframes hamster {
          from, to {
            transform: rotate(4deg) translate(1em, 5.5em);
          }
          50% {
            transform: rotate(0) translate(1em, 5.5em);
          }
        }

        @keyframes hamsterHead {
          from, 25%, 50%, 75%, to {
            transform: rotate(0);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(8deg);
          }
        }

        @keyframes hamsterEye {
          from, 90%, to {
            transform: scaleY(1);
          }
          95% {
            transform: scaleY(0);
          }
        }

        @keyframes hamsterEar {
          from, 25%, 50%, 75%, to {
            transform: rotate(0);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(12deg);
          }
        }

        @keyframes hamsterBody {
          from, 25%, 50%, 75%, to {
            transform: rotate(0);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(-2deg);
          }
        }

        @keyframes hamsterFRLimb {
          from, 25%, 50%, 75%, to {
            transform: rotate(50deg) translateZ(-1px);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(-30deg) translateZ(-1px);
          }
        }

        @keyframes hamsterFLLimb {
          from, 25%, 50%, 75%, to {
            transform: rotate(-30deg);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(50deg);
          }
        }

        @keyframes hamsterBRLimb {
          from, 25%, 50%, 75%, to {
            transform: rotate(-60deg) translateZ(-1px);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(20deg) translateZ(-1px);
          }
        }

        @keyframes hamsterBLLimb {
          from, 25%, 50%, 75%, to {
            transform: rotate(20deg);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(-60deg);
          }
        }

        @keyframes hamsterTail {
          from, 25%, 50%, 75%, to {
            transform: rotate(30deg) translateZ(-1px);
          }
          12.5%, 37.5%, 62.5%, 87.5% {
            transform: rotate(10deg) translateZ(-1px);
          }
        }

        @keyframes spoke {
          from {
            transform: rotate(0);
          }
          to {
            transform: rotate(-1turn);
          }
        }

        @keyframes lightBulb1 {
          0%, 20% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
          21%, 40% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
          41%, 100% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
        }

        @keyframes lightBulbOn {
          0%, 100% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
        }

        @keyframes lightBulb2 {
          0%, 40% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
          41%, 60% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
          61%, 100% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
        }

        @keyframes lightBulb3 {
          0%, 60% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
          61%, 80% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
          81%, 100% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
        }

        @keyframes lightBulb4 {
          0%, 80% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
          81%, 100% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
        }

        @keyframes lightBulb5 {
          0%, 100% {
            background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #fff9c4 100%);
            boxShadow: 0 0 20px rgba(255, 215, 0, 0.8);
            filter: brightness(1.3);
          }
          1%, 20% {
            background: linear-gradient(135deg, #ddd 0%, #eee 50%, #f5f5f5 100%);
            boxShadow: 0 0 5px rgba(200, 200, 200, 0.3);
            filter: brightness(0.7);
          }
        }

        @keyframes swingBulb1 {
          0% {
            transform: rotate(3deg);
          }
          50% {
            transform: rotate(-3deg);
          }
          100% {
            transform: rotate(3deg);
          }
        }

        @keyframes swingBulb2 {
          0% {
            transform: rotate(-2deg);
          }
          50% {
            transform: rotate(4deg);
          }
          100% {
            transform: rotate(-2deg);
          }
        }

        @keyframes swingBulb3 {
          0% {
            transform: rotate(4deg);
          }
          50% {
            transform: rotate(-2deg);
          }
          100% {
            transform: rotate(4deg);
          }
        }

        @keyframes swingBulb4 {
          0% {
            transform: rotate(-3deg);
          }
          50% {
            transform: rotate(3deg);
          }
          100% {
            transform: rotate(-3deg);
          }
        }

        @keyframes swingBulb5 {
          0% {
            transform: rotate(2deg);
          }
          50% {
            transform: rotate(-4deg);
          }
          100% {
            transform: rotate(2deg);
          }
        }

        @keyframes sweatDropDown1 {
          0% {
            opacity: 0;
            transform: rotate(0deg) translate(0px, 0px) scale(1);
          }
          10% {
            opacity: 1;
            transform: rotate(0deg) translate(2px, 3px) scale(1.1);
          }
          70% {
            opacity: 0.8;
            transform: rotate(0deg) translate(8px, 50px) scale(0.9);
          }
          100% {
            opacity: 0;
            transform: rotate(0deg) translate(12px, 65px) scale(0.6);
          }
        }

        @keyframes sweatDropRight1 {
          0% {
            opacity: 0;
            transform: rotate(-30deg) translate(0px, 0px) scale(1);
          }
          15% {
            opacity: 0.9;
            transform: rotate(-30deg) translate(8px, 2px) scale(1.05);
          }
          60% {
            opacity: 0.7;
            transform: rotate(-30deg) translate(45px, 15px) scale(0.8);
          }
          100% {
            opacity: 0;
            transform: rotate(-30deg) translate(60px, 25px) scale(0.5);
          }
        }

        @keyframes sweatDropDiagonal1 {
          0% {
            opacity: 0;
            transform: rotate(-20deg) translate(0px, 0px) scale(1);
          }
          12% {
            opacity: 0.8;
            transform: rotate(-20deg) translate(5px, 5px) scale(1);
          }
          75% {
            opacity: 0.6;
            transform: rotate(-20deg) translate(35px, 35px) scale(0.7);
          }
          100% {
            opacity: 0;
            transform: rotate(-20deg) translate(48px, 48px) scale(0.4);
          }
        }

        @keyframes sweatDropRight2 {
          0% {
            opacity: 0;
            transform: rotate(-40deg) translate(0px, 0px) scale(1);
          }
          20% {
            opacity: 0.7;
            transform: rotate(-40deg) translate(12px, 0px) scale(0.95);
          }
          80% {
            opacity: 0.5;
            transform: rotate(-40deg) translate(55px, 8px) scale(0.6);
          }
          100% {
            opacity: 0;
            transform: rotate(-40deg) translate(70px, 12px) scale(0.3);
          }
        }

        @keyframes sweatDropDown2 {
          0% {
            opacity: 0;
            transform: rotate(-10deg) translate(0px, 0px) scale(1);
          }
          8% {
            opacity: 0.6;
            transform: rotate(-10deg) translate(1px, 4px) scale(1);
          }
          65% {
            opacity: 0.4;
            transform: rotate(-10deg) translate(6px, 42px) scale(0.7);
          }
          100% {
            opacity: 0;
            transform: rotate(-10deg) translate(10px, 55px) scale(0.4);
          }
        }
      `}</style>

      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#000000",
          borderRadius: "15px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        {/* 좌측 상단 텍스트 */}
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            fontSize: "20px",
            fontFamily: "Paperlogy-4Regular",
            fontWeight: "400",
            color: "#ffffff",
            backgroundColor: "#000000",
            padding: "5px 8px",
            borderRadius: "4px",
            zIndex: 10,
          }}
        >
          주간 평균 시간
        </div>

        {/* 햄스터 챗바퀴 애니메이션 영역 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
            height: "100%",
            position: "relative",
            top: "20px",
          }}
        >
          {/* 챗바퀴 */}
          <div
            style={{
              background: "#ddd",
              border: "4px solid #999",
              position: "relative",
              width: "10em",
              height: "10em",
              borderRadius: "50%",
            }}
          >
            {/* 햄스터 */}
            <div
              style={{
                animation: isAnimationComplete
                  ? "none"
                  : "hamster 1s linear infinite",
                position: "absolute",
                width: "8.5em",
                height: "3.75em",
                transform: "rotate(4deg) translate(1em, 5.5em)",
                transformOrigin: "50% 0",
                zIndex: 1,
              }}
            >
              <div
                style={{
                  animation: isAnimationComplete
                    ? "none"
                    : "hamsterBody 1s ease-in-out infinite",
                  background: "hsl(30,90%,90%)",
                  borderRadius: "50% 30% 50% 30% / 15% 60% 40% 40%",
                  boxShadow:
                    "0.1em 0.75em 0 hsl(30,90%,55%) inset, 0.15em -0.5em 0 hsl(30,90%,80%) inset",
                  position: "absolute",
                  top: "0.25em",
                  left: "2em",
                  width: "4.5em",
                  height: "3em",
                  transformOrigin: "17% 50%",
                }}
              >
                {/* 햄스터 머리 */}
                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterHead 1s ease-in-out infinite",
                    background: "hsl(30,90%,55%)",
                    borderRadius: "70% 30% 0 100% / 40% 25% 25% 60%",
                    boxShadow:
                      "0 -0.25em 0 hsl(30,90%,80%) inset, 0.75em -1.55em 0 hsl(30,90%,90%) inset",
                    position: "absolute",
                    top: 0,
                    left: "-2em",
                    width: "2.75em",
                    height: "2.5em",
                    transformOrigin: "100% 50%",
                  }}
                >
                  {/* 귀 */}
                  <div
                    style={{
                      animation: isAnimationComplete
                        ? "none"
                        : "hamsterEar 1s ease-in-out infinite",
                      background: "hsl(0,90%,85%)",
                      borderRadius: "50%",
                      boxShadow: "-0.25em 0 hsl(30,90%,55%) inset",
                      position: "absolute",
                      top: "-0.25em",
                      right: "-0.25em",
                      width: "0.75em",
                      height: "0.75em",
                      transformOrigin: "50% 75%",
                    }}
                  />
                  {/* 눈 */}
                  <div
                    style={{
                      animation: isAnimationComplete
                        ? "none"
                        : "hamsterEye 1s linear infinite",
                      backgroundColor: "hsl(0,0%,0%)",
                      borderRadius: "50%",
                      position: "absolute",
                      top: "0.375em",
                      left: "1.25em",
                      width: "0.5em",
                      height: "0.5em",
                    }}
                  />
                  {/* 코 */}
                  <div
                    style={{
                      background: "hsl(0,90%,75%)",
                      borderRadius: "35% 65% 85% 15% / 70% 50% 50% 30%",
                      position: "absolute",
                      top: "0.75em",
                      left: 0,
                      width: "0.2em",
                      height: "0.25em",
                    }}
                  />
                </div>

                {/* 땀방울들 - 격렬한 운동 표현 */}
                {/* 첫 번째 땀방울 - 아래로 떨어짐 */}
                <div
                  style={{
                    position: "absolute",
                    top: "-0.6em",
                    left: "1.7em",
                    width: "0.6em",
                    height: "0.8em",
                    background:
                      "radial-gradient(ellipse at 70% 80%, rgba(200, 230, 255, 0.9), rgba(70, 130, 180, 0.9))",
                    borderRadius: "0% 50% 50% 50%",
                    transform: "rotate(0deg)",
                    animation: isAnimationComplete
                      ? "none"
                      : "sweatDropDown1 1.2s ease-out infinite",
                    border: "1px solid rgba(30, 80, 120, 0.6)",
                    boxShadow:
                      "inset 0.1em 0.1em 0.3em rgba(255, 255, 255, 0.7), 0 0.1em 0.3em rgba(0,0,0,0.2)",
                    opacity: isAnimationComplete ? 0 : 1,
                  }}
                />

                {/* 두 번째 땀방울 - 오른쪽으로 튐 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "2.2em",
                    width: "0.5em",
                    height: "0.7em",
                    background:
                      "radial-gradient(ellipse at 30% 20%, rgba(200, 230, 255, 0.8), rgba(70, 130, 180, 0.8))",
                    borderRadius: "0% 50% 50% 50%",
                    transform: "rotate(20deg)",
                    animation: isAnimationComplete
                      ? "none"
                      : "sweatDropRight1 1.4s ease-out infinite 0.2s",
                    border: "1px solid rgba(30, 80, 120, 0.5)",
                    boxShadow:
                      "inset 0.1em 0.1em 0.25em rgba(255, 255, 255, 0.6), 0 0.05em 0.2em rgba(0,0,0,0.15)",
                    opacity: isAnimationComplete ? 0 : 1,
                  }}
                />

                {/* 세 번째 땀방울 - 아래 오른쪽으로 튐 */}
                <div
                  style={{
                    position: "absolute",
                    top: "-0.3em",
                    left: "1.4em",
                    width: "0.45em",
                    height: "0.6em",
                    background:
                      "radial-gradient(ellipse at 30% 20%, rgba(200, 230, 255, 0.7), rgba(70, 130, 180, 0.7))",
                    borderRadius: "0% 50% 50% 50%",
                    transform: "rotate(60deg)",
                    animation: isAnimationComplete
                      ? "none"
                      : "sweatDropDiagonal1 1.6s ease-out infinite 0.4s",
                    border: "1px solid rgba(30, 80, 120, 0.4)",
                    boxShadow:
                      "inset 0.05em 0.05em 0.2em rgba(255, 255, 255, 0.5), 0 0.05em 0.15em rgba(0,0,0,0.1)",
                    opacity: isAnimationComplete ? 0 : 1,
                  }}
                />

                {/* 네 번째 땀방울 - 위쪽에서 오른쪽으로 */}
                <div
                  style={{
                    position: "absolute",
                    top: "-0.8em",
                    left: "2em",
                    width: "0.4em",
                    height: "0.55em",
                    background:
                      "radial-gradient(ellipse at 30% 20%, rgba(200, 230, 255, 0.6), rgba(70, 130, 180, 0.6))",
                    borderRadius: "0% 50% 50% 50%",
                    transform: "rotate(15deg)",
                    animation: isAnimationComplete
                      ? "none"
                      : "sweatDropRight2 1.8s ease-out infinite 0.6s",
                    border: "1px solid rgba(30, 80, 120, 0.3)",
                    boxShadow:
                      "inset 0.05em 0.05em 0.15em rgba(255, 255, 255, 0.4)",
                    opacity: isAnimationComplete ? 0 : 1,
                  }}
                />

                {/* 다섯 번째 땀방울 - 빠르게 아래로 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: "1.9em",
                    width: "0.35em",
                    height: "0.5em",
                    background:
                      "radial-gradient(ellipse at 30% 20%, rgba(200, 230, 255, 0.5), rgba(70, 130, 180, 0.5))",
                    borderRadius: "0% 50% 50% 50%",
                    transform: "rotate(50deg)",
                    animation: isAnimationComplete
                      ? "none"
                      : "sweatDropDown2 1s ease-out infinite 0.8s",
                    border: "1px solid rgba(30, 80, 120, 0.2)",
                    boxShadow:
                      "inset 0.03em 0.03em 0.1em rgba(255, 255, 255, 0.3)",
                    opacity: isAnimationComplete ? 0 : 1,
                  }}
                />

                {/* 앞다리들 */}
                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterFRLimb 1s linear infinite",
                    background:
                      "linear-gradient(hsl(30,90%,80%) 80%,hsl(0,90%,75%) 80%)",
                    clipPath:
                      "polygon(0 0,100% 0,70% 80%,60% 100%,0% 100%,40% 80%)",
                    position: "absolute",
                    top: "2em",
                    left: "0.5em",
                    width: "1em",
                    height: "1.5em",
                    transform: "rotate(15deg) translateZ(-1px)",
                    transformOrigin: "50% 0",
                  }}
                />

                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterFLLimb 1s linear infinite",
                    background:
                      "linear-gradient(hsl(30,90%,90%) 80%,hsl(0,90%,85%) 80%)",
                    clipPath:
                      "polygon(0 0,100% 0,70% 80%,60% 100%,0% 100%,40% 80%)",
                    position: "absolute",
                    top: "2em",
                    left: "0.5em",
                    width: "1em",
                    height: "1.5em",
                    transform: "rotate(15deg)",
                    transformOrigin: "50% 0",
                  }}
                />

                {/* 뒷다리들 */}
                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterBRLimb 1s linear infinite",
                    background:
                      "linear-gradient(hsl(30,90%,80%) 90%,hsl(0,90%,75%) 90%)",
                    borderRadius: "0.75em 0.75em 0 0",
                    clipPath:
                      "polygon(0 0,100% 0,100% 30%,70% 90%,70% 100%,30% 100%,40% 90%,0% 30%)",
                    position: "absolute",
                    top: "1em",
                    left: "2.8em",
                    width: "1.5em",
                    height: "2.5em",
                    transform: "rotate(-25deg) translateZ(-1px)",
                    transformOrigin: "50% 30%",
                  }}
                />

                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterBLLimb 1s linear infinite",
                    background:
                      "linear-gradient(hsl(30,90%,90%) 90%,hsl(0,90%,85%) 90%)",
                    borderRadius: "0.75em 0.75em 0 0",
                    clipPath:
                      "polygon(0 0,100% 0,100% 30%,70% 90%,70% 100%,30% 100%,40% 90%,0% 30%)",
                    position: "absolute",
                    top: "1em",
                    left: "2.8em",
                    width: "1.5em",
                    height: "2.5em",
                    transform: "rotate(-25deg)",
                    transformOrigin: "50% 30%",
                  }}
                />

                {/* 꼬리 */}
                <div
                  style={{
                    animation: isAnimationComplete
                      ? "none"
                      : "hamsterTail 1s linear infinite",
                    background: "hsl(0,90%,85%)",
                    borderRadius: "0.25em 50% 50% 0.25em",
                    boxShadow: "0 -0.2em 0 hsl(0,90%,75%) inset",
                    position: "absolute",
                    top: "1.2em",
                    right: "-0.8em",
                    width: "1em",
                    height: "0.5em",
                    transform: "rotate(20deg) translateZ(-1px)",
                    transformOrigin: "0.25em 0.25em",
                  }}
                />
              </div>
            </div>

            {/* 스포크 */}
            <div
              style={{
                animation: isAnimationComplete
                  ? "none"
                  : "spoke 1s linear infinite",
                background:
                  "radial-gradient(100% 100% at center,hsl(0,0%,60%) 4.8%,hsla(0,0%,60%,0) 5%), linear-gradient(hsla(0,0%,55%,0) 46.9%,hsl(0,0%,65%) 47% 52.9%,hsla(0,0%,65%,0) 53%) 50% 50% / 99% 99% no-repeat",
                position: "absolute",
                borderRadius: "50%",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
              }}
            />

            {/* 전구들 - 고르게 분산 배치 (좌측 2개, 중앙 1개, 우측 2개) */}
            {/* 전구 1 - 좌측 끝 */}
            <div
              style={{
                position: "absolute",
                top: "-2em",
                left: "-3em",
                width: "1em",
                height: "4em",
                zIndex: 3,
                transformOrigin: "50% 0%",
                animation: "swingBulb1 2s ease-in-out infinite",
              }}
            >
              {/* 전선 */}
              <div
                style={{
                  position: "absolute",
                  top: -20,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "2px",
                  height: "em",
                  background: "#333",
                  borderRadius: "1px",
                }}
              />
              {/* 나사 소켓 */}
              <div
                style={{
                  position: "absolute",
                  top: "2em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "0.6em",
                  background:
                    "linear-gradient(180deg, #333 0%, #555  50%, #888 100%)",
                  borderRadius: "4px 4px 0 0",
                  border: "1px solid #222",
                  boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.2)",
                }}
              >
                {/* 나사선 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.1em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
              </div>
              {/* 전구 유리구 - 소켓 아래 */}
              <div
                style={{
                  position: "absolute",
                  top: "2.6em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "1.4em",
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(240,240,240,0.8) 30%, rgba(220,220,220,0.6) 100%)",
                  borderRadius: "50% 50% 50% 50% / 70% 70% 30% 30%",
                  border: "1px solid rgba(200,200,200,0.5)",
                  boxShadow:
                    "inset 0 0.1em 0.3em rgba(255,255,255,0.8), inset 0 -0.1em 0.2em rgba(0,0,0,0.1)",
                  animation: isAnimationComplete
                    ? "lightBulbOn 1s ease-in-out infinite"
                    : "lightBulb1 2s ease-in-out infinite",
                }}
              >
                {/* 필라멘트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "0.6em",
                    height: "0.8em",
                    background: "none",
                    border: "1px solid #ff8c00",
                    borderRadius: "50%",
                    opacity: 0.7,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                </div>
                {/* 유리 하이라이트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "0.2em",
                    width: "0.3em",
                    height: "0.5em",
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.3) 100%)",
                    borderRadius: "50%",
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>

            {/* 전구 2 - 좌측 중간 */}
            <div
              style={{
                position: "absolute",
                top: "-3.5em",
                left: "1em",
                width: "1em",
                height: "3.5em",
                zIndex: 3,
                transformOrigin: "50% 0%",
                animation: "swingBulb2 2.2s ease-in-out infinite",
              }}
            >
              {/* 전선 */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "2px",
                  height: "1.5em",
                  background: "#333",
                  borderRadius: "1px",
                }}
              />
              {/* 나사 소켓 */}
              <div
                style={{
                  position: "absolute",
                  top: "1.5em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "0.6em",
                  background:
                    "linear-gradient(180deg, #333 0%, #555  50%, #888 100%)",
                  borderRadius: "4px 4px 0 0",
                  border: "1px solid #222",
                  boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.2)",
                }}
              >
                {/* 나사선 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.1em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
              </div>
              {/* 전구 유리구 - 소켓 아래 */}
              <div
                style={{
                  position: "absolute",
                  top: "2.1em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "1.4em",
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(240,240,240,0.8) 30%, rgba(220,220,220,0.6) 100%)",
                  borderRadius: "50% 50% 50% 50% / 70% 70% 30% 30%",
                  border: "1px solid rgba(200,200,200,0.5)",
                  boxShadow:
                    "inset 0 0.1em 0.3em rgba(255,255,255,0.8), inset 0 -0.1em 0.2em rgba(0,0,0,0.1)",
                  animation: isAnimationComplete
                    ? "lightBulbOn 1s ease-in-out infinite"
                    : "lightBulb2 2s ease-in-out infinite 0.3s",
                }}
              >
                {/* 필라멘트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "0.6em",
                    height: "0.8em",
                    background: "none",
                    border: "1px solid #ff8c00",
                    borderRadius: "50%",
                    opacity: 0.7,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                </div>
                {/* 유리 하이라이트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "0.2em",
                    width: "0.3em",
                    height: "0.5em",
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.3) 100%)",
                    borderRadius: "50%",
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>

            {/* 전구 3 - 중앙 */}
            <div
              style={{
                position: "absolute",
                top: "-4em",
                left: "50%",
                transform: "translateX(-50%)",
                width: "1em",
                height: "4.5em",
                zIndex: 3,
                transformOrigin: "50% 0%",
                animation: "swingBulb3 1.8s ease-in-out infinite",
              }}
            >
              {/* 전선 */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "2px",
                  height: "3em",
                  background: "#333",
                  borderRadius: "1px",
                }}
              />
              {/* 나사 소켓 */}
              <div
                style={{
                  position: "absolute",
                  top: "2.5em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "0.6em",
                  background:
                    "linear-gradient(180deg, #333 0%, #555  50%, #888 100%)",
                  borderRadius: "4px 4px 0 0",
                  border: "1px solid #222",
                  boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.2)",
                }}
              >
                {/* 나사선 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.1em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
              </div>
              {/* 전구 유리구 - 소켓 아래 */}
              <div
                style={{
                  position: "absolute",
                  top: "3.1em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "1.4em",
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(240,240,240,0.8) 30%, rgba(220,220,220,0.6) 100%)",
                  borderRadius: "50% 50% 50% 50% / 70% 70% 30% 30%",
                  border: "1px solid rgba(200,200,200,0.5)",
                  boxShadow:
                    "inset 0 0.1em 0.3em rgba(255,255,255,0.8), inset 0 -0.1em 0.2em rgba(0,0,0,0.1)",
                  animation: isAnimationComplete
                    ? "lightBulbOn 1s ease-in-out infinite"
                    : "lightBulb3 2s ease-in-out infinite 0.6s",
                }}
              >
                {/* 필라멘트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "0.6em",
                    height: "0.8em",
                    background: "none",
                    border: "1px solid #ff8c00",
                    borderRadius: "50%",
                    opacity: 0.7,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                </div>
                {/* 유리 하이라이트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "0.2em",
                    width: "0.3em",
                    height: "0.5em",
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.3) 100%)",
                    borderRadius: "50%",
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>

            {/* 전구 4 - 우측 중간 */}
            <div
              style={{
                position: "absolute",
                top: "-4em",
                right: "0em",
                width: "1em",
                height: "3.5em",
                zIndex: 3,
                transformOrigin: "50% 0%",
                animation: "swingBulb4 2.1s ease-in-out infinite",
              }}
            >
              {/* 전선 */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "2px",
                  height: "1.5em",
                  background: "#333",
                  borderRadius: "1px",
                }}
              />
              {/* 나사 소켓 */}
              <div
                style={{
                  position: "absolute",
                  top: "1.5em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "0.6em",
                  background:
                    "linear-gradient(180deg, #333 0%, #555  50%, #888 100%)",
                  borderRadius: "4px 4px 0 0",
                  border: "1px solid #222",
                  boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.2)",
                }}
              >
                {/* 나사선 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.1em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
              </div>
              {/* 전구 유리구 - 소켓 아래 */}
              <div
                style={{
                  position: "absolute",
                  top: "2.1em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "1.4em",
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(240,240,240,0.8) 30%, rgba(220,220,220,0.6) 100%)",
                  borderRadius: "50% 50% 50% 50% / 70% 70% 30% 30%",
                  border: "1px solid rgba(200,200,200,0.5)",
                  boxShadow:
                    "inset 0 0.1em 0.3em rgba(255,255,255,0.8), inset 0 -0.1em 0.2em rgba(0,0,0,0.1)",
                  animation: isAnimationComplete
                    ? "lightBulbOn 1s ease-in-out infinite"
                    : "lightBulb4 2s ease-in-out infinite 0.9s",
                }}
              >
                {/* 필라멘트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "0.6em",
                    height: "0.8em",
                    background: "none",
                    border: "1px solid #ff8c00",
                    borderRadius: "50%",
                    opacity: 0.7,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                </div>
                {/* 유리 하이라이트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "0.2em",
                    width: "0.3em",
                    height: "0.5em",
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.3) 100%)",
                    borderRadius: "50%",
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>

            {/* 전구 5 - 우측 끝 */}
            <div
              style={{
                position: "absolute",
                top: "-2em",
                right: "-3em",
                width: "1em",
                height: "4em",
                zIndex: 3,
                transformOrigin: "50% 0%",
                animation: "swingBulb5 1.9s ease-in-out infinite",
              }}
            >
              {/* 전선 */}
              <div
                style={{
                  position: "absolute",
                  top: -40,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "2px",
                  height: "6em",
                  background: "#333",
                  borderRadius: "1px",
                }}
              />
              {/* 나사 소켓 */}
              <div
                style={{
                  position: "absolute",
                  top: "2em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "0.6em",
                  background:
                    "linear-gradient(180deg, #333 0%, #555  50%, #888 100%)",
                  borderRadius: "4px 4px 0 0",
                  border: "1px solid #222",
                  boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.2)",
                }}
              >
                {/* 나사선 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.1em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "0.3em",
                    left: 0,
                    right: 0,
                    height: "1px",
                    background: "rgba(0,0,0,0.3)",
                    boxShadow: "0 0.1em 0 rgba(255,255,255,0.1)",
                  }}
                />
              </div>
              {/* 전구 유리구 - 소켓 아래 */}
              <div
                style={{
                  position: "absolute",
                  top: "2.6em",
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "1em",
                  height: "1.4em",
                  background:
                    "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(240,240,240,0.8) 30%, rgba(220,220,220,0.6) 100%)",
                  borderRadius: "50% 50% 50% 50% / 70% 70% 30% 30%",
                  border: "1px solid rgba(200,200,200,0.5)",
                  boxShadow:
                    "inset 0 0.1em 0.3em rgba(255,255,255,0.8), inset 0 -0.1em 0.2em rgba(0,0,0,0.1)",
                  animation: isAnimationComplete
                    ? "lightBulbOn 1s ease-in-out infinite"
                    : "lightBulb5 2s ease-in-out infinite 1.2s",
                }}
              >
                {/* 필라멘트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    width: "0.6em",
                    height: "0.8em",
                    background: "none",
                    border: "1px solid #ff8c00",
                    borderRadius: "50%",
                    opacity: 0.7,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      bottom: "20%",
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "0.4em",
                      height: "1px",
                      background: "#ff8c00",
                      borderRadius: "1px",
                    }}
                  />
                </div>
                {/* 유리 하이라이트 */}
                <div
                  style={{
                    position: "absolute",
                    top: "0.2em",
                    left: "0.2em",
                    width: "0.3em",
                    height: "0.5em",
                    background:
                      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.3) 100%)",
                    borderRadius: "50%",
                    opacity: 0.8,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 하단 중앙 시간 표시 */}
        <div
          style={{
            position: "absolute",
            bottom: "20px",
            right: 10,

            fontSize: "36px",
            fontFamily: "Paperlogy-6SemiBold",
            fontWeight: "600",
            color: "#ffffffff",
            textAlign: "center",
          }}
        >
          {currentTime.toFixed(1)}시간
        </div>
      </div>
    </>
  );
}
