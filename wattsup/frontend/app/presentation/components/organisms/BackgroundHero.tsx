interface BackgroundHeroProps {
  weeklyAnalysis?: {
    primaryUsageHour: number;
    peakDay?: { date?: string };
    mostUsedDevice?: { name?: string };
  } | null;
  formatHourToAmPmDetailed: (hour: number) => string;
  getBackgroundImage: (hour: number) => string;
}

export default function BackgroundHero({
  weeklyAnalysis,
  formatHourToAmPmDetailed,
  getBackgroundImage,
}: BackgroundHeroProps) {
  // 기본값 설정
  const primaryHour = weeklyAnalysis?.primaryUsageHour || 19; // 기본값: 오후 7시
  const imageFileName = getBackgroundImage(primaryHour);
  const imagePath = `/images/${imageFileName}`;
  const timeText = formatHourToAmPmDetailed(primaryHour);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "450px",
        height: "340px",
        margin: "10px auto 0px auto",
        padding: "0px 10px 5px 10px",
        boxSizing: "border-box",
        backgroundColor: "transparent",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          position: "relative",
          display: "flex",
          alignItems: "flex-end", // center → flex-end로 변경
          justifyContent: "center",
          borderRadius: "10px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
          overflow: "hidden",
          backgroundImage: `url(${imagePath})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          backgroundColor: "#f8f9fa", // fallback background
        }}
        onError={(e) => {
          console.error("이미지 로드 실패:", imagePath);
          // 배경을 그라데이션으로 대체
          const target = e.target as HTMLElement;
          target.style.backgroundImage =
            "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
        }}
      >
        {/* 아래쪽 그라데이션 오버레이 */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: "100%",
            height: "60%", // 전체 높이의 60% 차지
            background:
              "linear-gradient(to top, rgba(12, 12, 12, 0.4) 0%, rgba(0, 0, 0, 0) 100%)",
            zIndex: 1,
          }}
        />

        {/* 제목 - 상단 유지 */}
        <div
          style={{
            position: "absolute",
            top: "15px",
            left: "20px",
            fontSize: "18px",
            fontFamily: "Paperlogy-5Medium",
            fontWeight: 500,
            color: "#ffffff",
            zIndex: 2,
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.7)",
          }}
        >
          주 이용 시간대
        </div>

        {/* 중앙 시간 텍스트 - 하단으로 이동 */}
        <div
          style={{
            position: "absolute",
            bottom: "20px", // 하단에서 20px 위
            left: "50%",
            transform: "translateX(-50%)", // X축만 중앙 정렬
            fontSize: "36px", // 32px → 36px로 조금 더 크게
            fontFamily: "Paperlogy-6SemiBold",
            fontWeight: 600,
            color: "#ffffff",
            textAlign: "center",
            zIndex: 2,
            textShadow: "0 2px 4px rgba(0, 0, 0, 0.8)",
          }}
        >
          {timeText}
        </div>

        {/* 이미지가 로드되지 않는 경우를 위한 보조 이미지 요소 */}
        <img
          src={imagePath}
          alt="주 이용 시간대 배경"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            zIndex: 0,
            opacity: 0, // CSS background-image가 우선되도록 투명하게 설정
          }}
          onLoad={(e) => {
            // 이미지가 성공적으로 로드되면 보이게 설정
            const target = e.target as HTMLImageElement;
            target.style.opacity = "1";
          }}
          onError={(e) => {
            console.error("백그라운드 이미지 로드 실패:", imagePath);
            // 이미지 로드 실패시 대체 스타일 적용
            const parent = (e.target as HTMLImageElement).parentElement;
            if (parent) {
              parent.style.backgroundImage =
                "linear-gradient(135deg, #667eea 0%, #764ba2 100%)";
            }
          }}
        />
      </div>
    </div>
  );
}
