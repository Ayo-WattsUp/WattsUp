import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { userApi } from "../../../features/user/infrastructure/api/userApi";

const OAuthCallback: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("OAuth 콜백 처리 중...");

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        const searchParams = new URLSearchParams(location.search);
        const code = searchParams.get("code");
        const state = searchParams.get("state");

        if (!code) {
          setStatus("error");
          setMessage("인증 코드가 없습니다.");
          return;
        }

        // 1단계: authorization code 확인
        console.log("🔄 1단계: Authorization Code 확인 중...", { code, state });
        const callbackResult = await userApi.handleSmartThingsCallback(code, state || undefined, false);
        console.log("✅ 1단계 완료:", callbackResult);

        if (!callbackResult.success) {
          console.error("❌ 1단계 실패:", callbackResult);
          setStatus("error");
          setMessage(callbackResult.message || "OAuth 콜백 처리에 실패했습니다.");
          return;
        }

        setMessage("토큰 발급 중...");

        // 2단계: 실제 액세스 토큰 발급
        console.log("🔄 2단계: 액세스 토큰 발급 중...", callbackResult.authorizationCode);
        const tokenResult = await userApi.issueAccessToken(callbackResult.authorizationCode);
        console.log("✅ 2단계 완료:", tokenResult);

        if (tokenResult.success) {
          console.log("🎉 토큰 발급 성공!");
          console.log("📝 Access Token:", tokenResult.data.accessToken);
          console.log("🔄 Refresh Token:", tokenResult.data.refreshToken);
          console.log("⏰ Expires In:", tokenResult.data.expiresIn, "초");
          console.log("🏷️ Token Type:", tokenResult.data.tokenType);

          setStatus("success");
          setMessage("로그인 성공! 홈으로 이동합니다.");

          // 토큰을 localStorage에 저장
          if (tokenResult.data.accessToken) {
            localStorage.setItem("accessToken", tokenResult.data.accessToken);
            localStorage.setItem("refreshToken", tokenResult.data.refreshToken);
            localStorage.setItem("tokenType", tokenResult.data.tokenType);
            console.log("💾 토큰이 localStorage에 저장되었습니다.");
          }

          setTimeout(() => {
            navigate("/", { replace: true });
          }, 1500);
        } else {
          console.error("❌ 2단계 실패:", tokenResult);
          setStatus("error");
          setMessage("토큰 발급에 실패했습니다.");
        }
      } catch (error) {
        console.error("OAuth 콜백 처리 중 오류:", error);
        setStatus("error");
        setMessage("로그인 처리 중 오류가 발생했습니다.");
      }
    };

    handleOAuthCallback();
  }, [location.search, navigate]);

  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      height: "100vh",
      flexDirection: "column",
      gap: "20px"
    }}>
      {status === "loading" && (
        <>
          <div>로딩 중...</div>
          <div>{message}</div>
        </>
      )}

      {status === "success" && (
        <>
          <div style={{ color: "green" }}>✓ 성공</div>
          <div>{message}</div>
        </>
      )}

      {status === "error" && (
        <>
          <div style={{ color: "red" }}>✗ 오류</div>
          <div>{message}</div>
          <button onClick={() => navigate("/login")}>
            로그인 페이지로 돌아가기
          </button>
        </>
      )}
    </div>
  );
};

export default OAuthCallback;