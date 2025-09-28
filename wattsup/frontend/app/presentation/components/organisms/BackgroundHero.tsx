interface BackgroundHeroProps {
  imageName: string;
  title: string;
  centerText: string;
}

export default function BackgroundHero({
  imageName,
  title,
  centerText,
}: BackgroundHeroProps) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: "8px",
        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.05)",
        overflow: "hidden",
      }}
    >
      <img
        src={`/images/${imageName}`}
        alt="주 이용 시간대"
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: "8px",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "10px",
          left: "10px",
          fontSize: "16px",
          fontFamily: "Paperlogy-4Regular",
          fontWeight: 400,
          color: "#ffffff",
        }}
      >
        {title}
      </div>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          fontSize: "28px",
          fontFamily: "Paperlogy-6SemiBold",
          fontWeight: 600,
          color: "#ffffff",
          textAlign: "center",
          textShadow:
            "0.5px 0.5px 0 #000000, -0.5px -0.5px 0 #000000, 0.5px -0.5px 0 #000000, -0.5px 0.5px 0 #000000, 0 0.5px 0 #000000, 0 -0.5px 0 #000000, 0.5px 0 0 #000000, -0.5px 0 0 #000000",
          whiteSpace: "nowrap",
        }}
      >
        {centerText}
      </div>
    </div>
  );
}
