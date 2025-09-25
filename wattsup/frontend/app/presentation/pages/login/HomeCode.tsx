import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Clipboard } from "lucide-react";
import { httpClient } from "../../../shared/infrastructure/api/httpClient";

export default function HomeCode() {
  const [code, setCode] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const navigate = useNavigate();

  const handleInputChange = (index: number, value: string) => {
    // 에러 상태 초기화
    if (isError) {
      setIsError(false);
    }

    // 숫자와 영어 대문자만 허용 (소문자는 대문자로 변환)
    const upperValue = value.toUpperCase();
    const validValue = upperValue.replace(/[^0-9A-Z]/g, "");

    // 현재 코드를 배열로 변환
    const newCodeArray = code.split("");
    newCodeArray[index] = validValue;

    // 빈 문자열이 아닌 경우에만 업데이트
    const newCode = newCodeArray.join("");
    setCode(newCode);

    // 다음 필드로 자동 이동 (값이 입력된 경우)
    if (validValue && index < 5) {
      const nextInput = document.querySelector(
        `input[data-index="${index + 1}"]`
      ) as HTMLInputElement;
      nextInput?.focus();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData("text");
    const validText = pastedText
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, "")
      .slice(0, 6);

    if (validText) {
      setCode(validText);
      // 붙여넣기 후 마지막 입력된 필드 다음으로 포커스 이동
      const nextIndex = Math.min(validText.length, 5);
      const nextInput = document.querySelector(
        `input[data-index="${nextIndex}"]`
      ) as HTMLInputElement;
      nextInput?.focus();
    }
  };

  const handlePasteButton = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const validText = text
        .toUpperCase()
        .replace(/[^0-9A-Z]/g, "")
        .slice(0, 6);

      if (validText) {
        setCode(validText);
        // 붙여넣기 후 마지막 입력된 필드 다음으로 포커스 이동
        const nextIndex = Math.min(validText.length, 5);
        const nextInput = document.querySelector(
          `input[data-index="${nextIndex}"]`
        ) as HTMLInputElement;
        nextInput?.focus();
      } else {
        alert("유효한 코드를 붙여넣어주세요. (숫자와 영어 대문자만 가능)");
      }
    } catch (error) {
      console.error("붙여넣기 실패:", error);
      alert("붙여넣기에 실패했습니다. 다시 시도해주세요.");
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    // 백스페이스 시 이전 필드로 이동
    if (e.key === "Backspace" && !code[index] && index > 0) {
      const prevInput = document.querySelector(
        `input[data-index="${index - 1}"]`
      ) as HTMLInputElement;
      prevInput?.focus();
    }
  };

  const handleSubmit = async () => {
    if (code.length !== 6) {
      alert("6자리 코드를 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setIsError(false);
    try {
      console.log("🔄 가족코드로 연결 로그인 시도:", code);

      // 요청 전 쿠키 상태 확인
      console.log("📋 요청 전 쿠키 상태:", document.cookie);

      // 가족코드로 로그인 API 호출 (withCredentials 직접 설정)
      const response = await httpClient.post(
        "/api/v1/auth/connection-login",
        {
          connectionCode: code,
        },
        {
          withCredentials: true,
        }
      );

      console.log("✅ API 응답:", response.data);
      console.log("🍪 응답 후 쿠키 상태:", document.cookie);
      console.log("📋 전체 응답 헤더:", response.headers);
      console.log("📋 Set-Cookie 헤더:", response.headers['set-cookie']);
      console.log("📋 withCredentials 설정:", response.config.withCredentials);

      if (response.data.success && response.data.data.cookieSet) {
        console.log("🎉 가족계정 연결 성공!");

        // Set-Cookie 헤더는 JavaScript에서 읽을 수 없음 (CORS 보안 정책)
        // 하지만 브라우저가 자동으로 쿠키를 설정함
        console.log("🍪 쿠키 설정 완료 (Set-Cookie 헤더는 JavaScript에서 읽을 수 없지만 정상 동작)");

        // 임시: 응답에 토큰이 있다면 localStorage에 저장
        if (response.data.data.token) {
          console.log("💾 응답에서 토큰을 찾아 localStorage에 저장합니다.");
          localStorage.setItem('jwt_token', response.data.data.token);
        } else {
          // Set-Cookie 헤더에서 토큰 파싱 시도 (CORS로 막힐 수 있음)
          const setCookieHeader = response.headers['set-cookie'];
          if (setCookieHeader) {
            // setCookieHeader가 배열일 수 있으므로 처리
            const cookieString = Array.isArray(setCookieHeader)
              ? setCookieHeader.join('; ')
              : setCookieHeader;
            const match = cookieString.match(/WATTSUP_AUTH=([^;]+)/);
            if (match) {
              console.log("💾 Set-Cookie에서 토큰을 파싱하여 localStorage에 저장합니다.");
              localStorage.setItem('jwt_token', match[1]);
            }
          }
        }

        console.log("🏠 3초 후 홈으로 이동...");

        // 쿠키 설정이 완료되길 기다린 후 이동
        setTimeout(() => {
          console.log("🏠 홈으로 이동 중...");
          console.log("🍪 이동 전 쿠키 상태:", document.cookie);
          navigate("/");
        }, 3000);
      } else {
        console.error("❌ 로그인 실패:", response.data);
        setIsError(true);
      }
    } catch (error: unknown) {
      console.error("❌ 코드 검증 실패:", error);
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  return (
    <div
      style={{
        width: "400px",
        height: "800px",
        position: "relative",
        overflow: "hidden",
        margin: "0 auto",
      }}
    >
      {/* 메인 그라데이션 배경 */}
      <div
        style={{
          width: "100%",
          height: "100%",
          left: 0,
          top: 0,
          position: "absolute",
          background:
            "linear-gradient(224deg, #B1FFDC 0%, #35A9FF 47%, #477DF9 75%, #585AF5 89%, #61A2E2 100%)",
        }}
      />

      {/* 뒤로가기 버튼 */}
      <button
        onClick={handleBack}
        style={{
          position: "absolute",
          top: "60px",
          left: "20px",
          width: "40px",
          height: "40px",
          borderRadius: "50%",
          backgroundColor: "white",
          border: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          zIndex: 10,
        }}
      >
        <ArrowLeft size={20} color="#333" />
      </button>

      {/* 메인 컨테이너 */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "320px",
          backgroundColor: "white",
          borderRadius: "16px",
          padding: "32px 24px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)",
          textAlign: "center",
          zIndex: 2,
        }}
      >
        {/* 제목 */}
        <h1
          style={{
            fontSize: "24px",
            fontFamily: "Paperlogy-6SemiBold, sans-serif",
            color: "#333",
            marginBottom: "8px",
            fontWeight: "600",
          }}
        >
          가족계정 연결
        </h1>

        {/* 설명 */}
        <p
          style={{
            fontSize: "14px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            color: isError ? "#ff4444" : "#666",
            marginBottom: "32px",
            lineHeight: "1.5",
          }}
        >
          {isError
            ? "올바른 코드를 입력해주세요."
            : "6자리 코드를 입력해주세요"}
        </p>

        {/* 코드 입력 필드 컨테이너 */}
        <div
          style={{
            position: "relative",
            display: "flex",
            gap: "8px",
            justifyContent: "center",
            marginBottom: "32px",
          }}
        >
          {/* 붙여넣기 버튼 */}
          <button
            onClick={handlePasteButton}
            style={{
              position: "absolute",
              top: "-30px",
              right: "-10px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: "transparent",
              border: "none",
              color: "#999",
              fontSize: "12px",
              fontFamily: "Paperlogy-4Regular, sans-serif",
              cursor: "pointer",
              padding: "6px 8px",
              borderRadius: "4px",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "#f5f5f5";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
            }}
          >
            <Clipboard size={14} />
            <span>붙여넣기</span>
          </button>

          {Array.from({ length: 6 }, (_, index) => (
            <input
              key={index}
              data-index={index}
              type="text"
              maxLength={1}
              value={code[index] || ""}
              onChange={(e) => handleInputChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              style={{
                width: "40px",
                height: "48px",
                border: `2px solid ${
                  isError ? "#ff4444" : code[index] ? "#477DF9" : "#e0e0e0"
                }`,
                borderRadius: "8px",
                textAlign: "center",
                fontSize: "20px",
                fontFamily: "Paperlogy-5Medium, sans-serif",
                fontWeight: "500",
                color: isError ? "#ff4444" : "#333",
                backgroundColor: isError
                  ? "#fff5f5"
                  : code[index]
                    ? "#f0f4ff"
                    : "white",
                transition: "all 0.2s ease",
                outline: "none",
                textTransform: "uppercase",
              }}
            />
          ))}
        </div>

        {/* 연결 버튼 */}
        <button
          onClick={handleSubmit}
          disabled={code.length !== 6 || isLoading}
          style={{
            width: "100%",
            height: "48px",
            backgroundColor: code.length === 6 ? "#477DF9" : "#e0e0e0",
            color: code.length === 6 ? "white" : "#999",
            border: "none",
            borderRadius: "12px",
            fontSize: "16px",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            fontWeight: "500",
            cursor: code.length === 6 ? "pointer" : "not-allowed",
            transition: "all 0.2s ease",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          {isLoading ? (
            <>
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  border: "2px solid transparent",
                  borderTop: "2px solid white",
                  borderRadius: "50%",
                  animation: "spin 1s linear infinite",
                }}
              />
              연결 중...
            </>
          ) : (
            "가족계정 연결하기"
          )}
        </button>

        {/* 도움말 텍스트 */}
        <p
          style={{
            fontSize: "12px",
            fontFamily: "Paperlogy-4Regular, sans-serif",
            color: "#999",
            marginTop: "16px",
            lineHeight: "1.4",
          }}
        >
          계정 연결을 위해 가족 코드가 필요합니다.
        </p>
      </div>

      {/* 스피너 애니메이션 */}
      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
}
