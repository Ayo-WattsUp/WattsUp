interface RecommendAlertProps {
  text: string;
  text2?: string;
  buttonText: string;
  onButtonClick?: () => void;
  className?: string;
}

export default function RecommendAlert({
  text,
  text2,
  buttonText,
  onButtonClick,
  className = "",
}: RecommendAlertProps) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        backgroundColor: "#E3F2FD",
        borderRadius: "12px",
        padding: "16px",
        marginBottom: "12px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div
        style={{
          fontSize: "16px",
          fontFamily: "Paperlogy-5Medium",
          fontWeight: "500",
          color: "#1976D2",
          margin: 0,
          lineHeight: "1.5",
        }}
      >
        <div>{text}</div>
        {text2 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: "8px",
            }}
          >
            <span
              style={{ fontFamily: "Paperlogy-5Medium", fontWeight: "500" }}
            >
              {text2}
            </span>
            <button
              onClick={onButtonClick}
              style={{
                backgroundColor: "#1976D2",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "14px",
                fontWeight: "500",
                cursor: "pointer",
                fontFamily: "Paperlogy-5Medium",
              }}
            >
              {buttonText}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
