import { useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";

export const useOAuthHandler = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const handleLocationIdConnection = useCallback(
    async (locationId: string, source: string) => {
      try {
        localStorage.clear();

        const codeResponse = await fetch(
          `/smart/auth/code?locationId=${locationId}`,
          {
            method: "GET",
            credentials: "include",
          }
        );
        const codeData = await codeResponse.json();
        const connectionCode = codeData.connectionCode;
        if (!connectionCode) {
          throw new Error("connectionCode가 없습니다");
        }

        const loginResponse = await fetch("/api/v1/auth/connection-login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            connectionCode,
          }),
        });

        const loginData = await loginResponse.json();

        if (loginData.success && loginData.data?.cookieSet) {
          if (loginData.data.token) {
            localStorage.setItem("jwt_token", loginData.data.token);
          }
        } else {
          console.error(`❌ ${source} connection-login 실패:`, loginData);
        }
      } catch (error) {
        console.error(`❌ ${source} 연동 프로세스 실패:`, error);
      }
    },
    []
  );

  useEffect(() => {
    const auth = searchParams.get("auth");
    const setup = searchParams.get("setup");
    const message = searchParams.get("message");
    const code = searchParams.get("code");
    const locationId = searchParams.get("locationId");

    if (auth === "success") {
      if (code) {
        fetch("/smart/auth/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            authorizationCode: code,
          }),
        })
          .then((response) => response.json())
          .then((data) => {
            if (data.success && data.data) {
              localStorage.setItem("accessToken", data.data.accessToken);
              localStorage.setItem("refreshToken", data.data.refreshToken);
              localStorage.setItem("tokenType", data.data.tokenType);
            }
          })
          .catch((error) => {
            console.error("❌ 토큰 발급 실패:", error);
          });
      }

      setSearchParams({}, { replace: true });
    } else if (auth === "error") {
      console.error("❌ OAuth 로그인 실패:", message);
      setSearchParams({}, { replace: true });
    }

    const cookies = document.cookie.split(";").reduce(
      (acc, cookie) => {
        const [key, value] = cookie.trim().split("=");
        acc[key] = value;
        return acc;
      },
      {} as Record<string, string>
    );

    const cookieLocationId = cookies["locationId"];
    if (cookieLocationId && !auth && !locationId) {
      handleLocationIdConnection(cookieLocationId, "OAuth 쿠키");
    }

    if (locationId && !auth) {
      handleLocationIdConnection(locationId, "URL 파라미터");
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, handleLocationIdConnection]);

  return { handleLocationIdConnection };
};
