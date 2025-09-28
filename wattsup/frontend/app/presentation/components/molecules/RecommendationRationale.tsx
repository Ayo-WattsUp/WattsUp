interface RecommendationRationaleProps {
  rationale: string;
  score?: number;
  className?: string;
}

export default function RecommendationRationale({
  rationale,
  score,
  className = "",
}: RecommendationRationaleProps) {
  // rationale 텍스트를 줄바꿈으로 분리하고 불릿 포인트 추출
  const parseRationale = (text: string) => {
    const lines = text.split("\n").filter((line) => line.trim());
    const sections = [];
    let currentSection = { title: "", content: "", bullets: [] as string[] };

    for (const line of lines) {
      const trimmedLine = line.trim();

      // 제목인지 확인 (•로 시작하지 않고, 다음 줄이 •로 시작하는 경우)
      if (!trimmedLine.startsWith("•") && trimmedLine.length > 0) {
        if (
          currentSection.title ||
          currentSection.content ||
          currentSection.bullets.length > 0
        ) {
          sections.push({ ...currentSection });
          currentSection = { title: "", content: "", bullets: [] };
        }

        if (
          trimmedLine.includes("추천드립니다") ||
          trimmedLine.includes("교체를")
        ) {
          currentSection.title = trimmedLine;
        } else {
          currentSection.content = trimmedLine;
        }
      } else if (trimmedLine.startsWith("•")) {
        // 불릿 포인트 추출
        const bulletText = trimmedLine.replace("•", "").trim();
        currentSection.bullets.push(bulletText);
      }
    }

    // 마지막 섹션 추가
    if (
      currentSection.title ||
      currentSection.content ||
      currentSection.bullets.length > 0
    ) {
      sections.push(currentSection);
    }

    return sections;
  };

  const sections = parseRationale(rationale);

  return (
    <div className={className} style={{ marginBottom: "24px" }}>
      {/* 점수 표시 */}
      {score !== undefined && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: "16px",
            padding: "12px",
            backgroundColor: "#F0F9FF",
            borderRadius: "8px",
            border: "1px solid #E0F2FE",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              backgroundColor:
                score >= 0.7 ? "#10B981" : score >= 0.5 ? "#F59E0B" : "#EF4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginRight: "12px",
            }}
          >
            <span
              style={{
                color: "white",
                fontSize: "14px",
                fontWeight: "600",
                fontFamily: "Paperlogy-5Medium",
              }}
            >
              {Math.round(score * 100)}
            </span>
          </div>
          <div>
            <div
              style={{
                fontSize: "14px",
                fontWeight: "600",
                color: "#1F2937",
                fontFamily: "Paperlogy-5Medium",
              }}
            >
              추천 점수
            </div>
            <div
              style={{
                fontSize: "12px",
                color: "#6B7280",
                fontFamily: "Paperlogy-4Regular",
              }}
            >
              {score >= 0.7 ? "매우 추천" : score >= 0.5 ? "추천" : "보통"}
            </div>
          </div>
        </div>
      )}

      {/* 추천 이유 섹션들 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <h3
          style={{
            fontSize: "16px",
            fontWeight: "600",
            color: "#1F2937",
            marginBottom: "16px",
            fontFamily: "Paperlogy-5Medium",
          }}
        >
          💡 추천 이유
        </h3>

        {sections.map((section, index) => (
          <div
            key={index}
            style={{ marginBottom: index < sections.length - 1 ? "20px" : "0" }}
          >
            {/* 제목 */}
            {section.title && (
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: "600",
                  color: "#374151",
                  marginBottom: "12px",
                  lineHeight: "1.5",
                  fontFamily: "Paperlogy-5Medium",
                }}
              >
                {section.title}
              </div>
            )}

            {/* 내용 */}
            {section.content && (
              <div
                style={{
                  fontSize: "14px",
                  color: "#4B5563",
                  marginBottom: "12px",
                  lineHeight: "1.6",
                  fontFamily: "Paperlogy-4Regular",
                }}
              >
                {section.content}
              </div>
            )}

            {/* 불릿 포인트들 */}
            {section.bullets.length > 0 && (
              <div style={{ marginLeft: "8px" }}>
                {section.bullets.map((bullet, bulletIndex) => (
                  <div
                    key={bulletIndex}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      marginBottom: "8px",
                      fontSize: "14px",
                      color: "#4B5563",
                      lineHeight: "1.5",
                      fontFamily: "Paperlogy-4Regular",
                    }}
                  >
                    <span
                      style={{
                        color: "#10B981",
                        marginRight: "8px",
                        marginTop: "2px",
                        fontSize: "12px",
                      }}
                    >
                      •
                    </span>
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
