interface RecommendAlertProps {
  text: string;
  text2?: string;
  buttonText: string;
  onButtonClick?: () => void;
  onClose?: () => void;
  className?: string;
}

export default function RecommendAlert({
  text,
  text2,
  buttonText,
  onButtonClick,
  onClose,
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
        gap: "1px",
      }}
    >
      <div
        style={{
          fontSize: "16px",
          fontWeight: "500",
          color: "#1976D2",
          margin: 0,
          lineHeight: "1.5",
        }}
      >
        {text}
      </div>
      {text2 && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div
            style={{
              fontSize: "16px",
              fontWeight: "500",
              color: "#1976D2",
              margin: 0,
              lineHeight: "1.5",
              flex: 1,
            }}
          >
            {text2}
          </div>
          <div
            style={{
              display: "flex",
              gap: "8px",
              alignItems: "center",
            }}
          >
            {onClose && (
              <button
                onClick={onClose}
                style={{
                  backgroundColor: "transparent",
                  border: "none",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "16px",
                  color: "#666",
                  width: "24px",
                  height: "24px",
                }}
              >
                ✕
              </button>
            )}
            <button
              onClick={onButtonClick}
              style={{
                backgroundColor: "#1976D2",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "16px",
                fontWeight: "500",
                cursor: "pointer",
              }}
            >
              {buttonText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
