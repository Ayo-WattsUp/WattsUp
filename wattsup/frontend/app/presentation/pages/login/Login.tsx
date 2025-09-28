import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import wattsLogo from "../../../shared/assets/icons/watts.svg";
import {
  useSmartThingsLogin,
  useSmartThingsCallback,
} from "../../../features/user/application/hooks/useUsers";

export default function Login() {
  const [isSignUp, setIsSignUp] = useState<boolean | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const smartThingsLogin = useSmartThingsLogin();
  const smartThingsCallback = useSmartThingsCallback();

  // 로그인 성공 후 리다이렉트할 경로 결정
  const getRedirectPath = () => {
    const from = location.state?.from?.pathname || "/";
    return from;
  };

  // SmartThings 콜백 처리
  const handleSmartThingsCallback = useCallback(
    async (code: string, state?: string | null) => {
      try {
        await smartThingsCallback.mutateAsync({
          code,
          state: state || undefined,
        });
        // 콜백 처리 성공 시 원래 페이지로 이동
        const redirectPath = getRedirectPath();
        navigate(redirectPath, { replace: true });
      } catch (error) {
        console.error("SmartThings 콜백 처리 실패:", error);
      }
    },
    [smartThingsCallback, navigate, location.state]
  );

  // URL 파라미터에서 code와 state 확인
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");
    const state = urlParams.get("state");

    if (code) {
      // ST OAuth 콜백 처리
      handleSmartThingsCallback(code, state);
    }
  }, [handleSmartThingsCallback]);

  // SmartThings 로그인 에러 처리
  const handleSmartThingsLogin = () => {
    if (smartThingsLogin.isPending) return;
    smartThingsLogin.mutate();
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* 메인 그라데이션 배경 */}
      <div
        style={{
          width: "100vw",
          height: "100vh",
          left: 0,
          top: 0,
          position: "absolute",
          background:
            "linear-gradient(224deg, #B1FFDC 0%, #35A9FF 47%, #477DF9 75%, #585AF5 89%, #61A2E2 100%)",
        }}
      />
      {/* 와츠업 로고 (배경에 배치) */}
      <div
        style={{
          position: "fixed",
          top: "60px",
          left: "0",
          width: "100vw",
          display: "flex",
          justifyContent: "center",
          zIndex: 1,
        }}
      >
        <img
          src={wattsLogo}
          alt="와츠업 로고"
          style={{
            width: "100vw",
            maxWidth: "none",
            height: "auto",
            opacity: 1,
            // filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.2))",
          }}
        />
      </div>
      {/* 메인 타이틀 */}
      <div
        style={{
          width: "350px",
          left: "25px",
          top: "430px",
          position: "absolute",
          color: "white",
          fontSize: "42px",
          fontFamily: "Paperlogy-6SemiBold, sans-serif",
          fontWeight: "400",
          lineHeight: "1.1",
          zIndex: 2,
        }}
      >
        와썹과 함께
        <br />
        편리한 전력측정
      </div>
      {/* 설명 텍스트 */}
      <div
        style={{
          width: "350px",
          left: "25px",
          top: "550px",
          position: "absolute",
          color: "white",
          fontSize: "15px",
          fontFamily: "Paperlogy-4Regular, sans-serif",
          fontWeight: "400",
          lineHeight: "1.4",
          zIndex: 2,
        }}
      >
        실시간 전력 사용량을 언제든 확인할 수 있습니다. <br /> 효율적인 에너지
        관리를 시작해보세요.
      </div>
      {/* 새로 연결하기 버튼 배경 */}
      <div
        style={{
          width: "280px",
          height: "50px",
          left: "50%",
          top: "660px",
          position: "absolute",
          transform: "translateX(-50%)",
          background: "white",
          borderRadius: "10px",
          zIndex: 2,
        }}
      />
      {/* 새로 연결하기 버튼 텍스트 */}
      <button
        onClick={handleSmartThingsLogin}
        disabled={smartThingsLogin.isPending}
        style={{
          width: "280px",
          height: "55px",
          left: "50%",
          top: "658px",
          position: "absolute",
          transform: "translateX(-50%)",
          background: "transparent",
          border: "none",
          color: smartThingsLogin.isPending ? "#999" : "#477DF9",
          fontSize: "16px",
          fontFamily: "Paperlogy-5Medium, sans-serif",
          cursor: smartThingsLogin.isPending ? "not-allowed" : "pointer",
          zIndex: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {smartThingsLogin.isPending ? "연결 중..." : "새로 연결하기"}
      </button>
      {/* 에러 메시지 표시 */}
      {smartThingsLogin.error && (
        <div
          style={{
            position: "absolute",
            top: "45%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "white",
            color: "#477DF9",
            fontSize: "16px",
            fontFamily: "Paperlogy-5Medium, sans-serif",
            padding: "20px 20px",
            borderRadius: "10px",
            zIndex: 3,
            maxWidth: "360px",
            textAlign: "center",
            boxShadow: "0 1px 10px rgba(0,0,0,0.2)",
          }}
        >
          {smartThingsLogin.error instanceof Error
            ? smartThingsLogin.error.message
            : "SmartThings 연결에 실패했습니다. 다시 시도해주세요."}
        </div>
      )}
      {/* 가족계정 연결 텍스트 링크 */}
      <button
        onClick={() => navigate("/home-code")}
        style={{
          position: "absolute",
          bottom: "max(50px, env(safe-area-inset-bottom))",
          left: "50%",
          transform: "translateX(-50%)",
          background: "transparent",
          border: "none",
          color: "rgba(255, 255, 255, 0.8)",
          fontSize: "14px",
          fontFamily: "Paperlogy-4Regular, sans-serif",
          cursor: "pointer",
          zIndex: 3,
          textDecoration: "underline",
          whiteSpace: "nowrap",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        이미 계정이 있나요? 가족계정 연결하기
      </button>
      {/* 모달 오버레이 */}
      {isSignUp !== null && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          {/* 로그인/회원가입 폼 */}
          <div
            style={{
              width: "280px",
              padding: "30px",
              backgroundColor: "white",
              borderRadius: "20px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            }}
          >
            <h2
              style={{
                textAlign: "center",
                marginBottom: "25px",
                fontSize: "22px",
                fontFamily: "Paperlogy-6SemiBold, sans-serif",
                color: "#333",
              }}
            >
              {isSignUp ? "새로 연결하기" : "가족계정 연결"}
            </h2>

            <div style={{ marginBottom: "15px" }}>
              <input
                type="email"
                placeholder="이메일"
                style={{
                  width: "100%",
                  height: "45px",
                  padding: "0 15px",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                  fontSize: "15px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: "15px" }}>
              <input
                type="password"
                placeholder="비밀번호"
                style={{
                  width: "100%",
                  height: "45px",
                  padding: "0 15px",
                  borderRadius: "10px",
                  border: "1px solid #ddd",
                  fontSize: "15px",
                  fontFamily: "Paperlogy-4Regular, sans-serif",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {isSignUp && (
              <div style={{ marginBottom: "15px" }}>
                <input
                  type="password"
                  placeholder="비밀번호 확인"
                  style={{
                    width: "100%",
                    height: "45px",
                    padding: "0 15px",
                    borderRadius: "10px",
                    border: "1px solid #ddd",
                    fontSize: "15px",
                    fontFamily: "Paperlogy-4Regular, sans-serif",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", marginTop: "25px" }}>
              <button
                onClick={() => setIsSignUp(null)}
                style={{
                  flex: 1,
                  height: "45px",
                  backgroundColor: "#f5f5f5",
                  border: "none",
                  borderRadius: "10px",
                  fontSize: "15px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
              >
                취소
              </button>
              <button
                style={{
                  flex: 1,
                  height: "45px",
                  backgroundColor: "#477DF9",
                  border: "none",
                  borderRadius: "10px",
                  color: "white",
                  fontSize: "15px",
                  fontFamily: "Paperlogy-5Medium, sans-serif",
                  cursor: "pointer",
                }}
              >
                {isSignUp ? "회원가입" : "로그인"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
