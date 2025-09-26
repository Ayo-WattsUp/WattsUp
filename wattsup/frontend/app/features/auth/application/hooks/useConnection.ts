import { useMutation } from "@tanstack/react-query";
import { connectionApi } from "../../infrastructure/api/connectionApi";
import { useState } from "react";

/**
 * 연결 코드 발급 훅
 */
export const useIssueConnectionCode = () => {
  return useMutation({
    mutationFn: (locationId: string) => {
      console.log(
        "🔄 connectionApi.issueConnectionCode 호출 시작:",
        locationId
      );
      return connectionApi.issueConnectionCode(locationId);
    },
    onSuccess: (data) => {
      console.log("🎉 연결 코드 발급 훅 성공:", data.connectionCode);
      console.log("📋 발급된 전체 응답:", data);
    },
    onError: (error) => {
      console.error("❌ 연결 코드 발급 훅 실패:", error);
      console.error("📋 에러 상세:", error);
    },
  });
};

/**
 * 연결 로그인 훅
 */
export const useConnectionLogin = () => {
  return useMutation({
    mutationFn: (connectionCode: string) => {
      console.log(
        "🔄 connectionApi.connectionLogin 호출 시작:",
        connectionCode
      );

      // 계정 연결 시 LocalStorage 초기화
      localStorage.clear();
      console.log("🧹 LocalStorage 초기화 완료");

      return connectionApi.connectionLogin(connectionCode);
    },
    onSuccess: (data) => {
      console.log("🎉 연결 로그인 훅 성공:", data.data.cookieSet);
      console.log("📋 로그인 전체 응답:", data);
      console.log("🍪 쿠키 설정 상태:", data.data.cookieSet);

      if (data.success && data.data.cookieSet) {
        console.log("🎉 계정 연결 성공!");

        // Set-Cookie 헤더는 JavaScript에서 읽을 수 없음 (CORS 보안 정책)
        // 하지만 브라우저가 자동으로 쿠키를 설정함
        console.log(
          "🍪 쿠키 설정 완료 (Set-Cookie 헤더는 JavaScript에서 읽을 수 없지만 정상 동작)"
        );

        // 임시: 응답에 토큰이 있다면 localStorage에 저장
        if (data.data.token) {
          console.log("💾 응답에서 토큰을 찾아 localStorage에 저장합니다.");
          localStorage.setItem("jwt_token", data.data.token);
        }

        console.log("🏠 3초 후 홈으로 이동...");

        // 쿠키 설정이 완료되길 기다린 후 이동
        setTimeout(() => {
          console.log("🏠 홈으로 이동 중...");
          console.log("🍪 이동 전 쿠키 상태:", document.cookie);
          window.location.href = "/";
        }, 3000);
      } else {
        console.error("❌ 로그인 실패:", data);
      }
    },
    onError: (error) => {
      console.error("❌ 연결 로그인 훅 실패:", error);
      console.error("📋 로그인 에러 상세:", error);
    },
  });
};

/**
 * 연결 프로세스 통합 관리 훅
 */
export const useConnectionProcess = () => {
  const [currentStep, setCurrentStep] = useState<
    "idle" | "issuing" | "connecting" | "success" | "error"
  >("idle");
  const [connectionCode, setConnectionCode] = useState<string>("");
  const [error, setError] = useState<string>("");

  const issueCodeMutation = useIssueConnectionCode();
  const connectionLoginMutation = useConnectionLogin();

  const startConnectionProcess = async (locationId: string) => {
    try {
      console.log("🔄 연결 프로세스 시작:", locationId);
      console.log("🔄 현재 상태:", currentStep);
      setCurrentStep("issuing");
      setError("");

      console.log("🔄 1단계: 연결 코드 발급 시작");
      console.log("📋 issueCodeMutation 호출 전...");

      // 1단계: 연결 코드 발급
      const codeResult = await issueCodeMutation.mutateAsync(locationId);
      console.log(
        "✅ 1단계 완료 - 연결 코드 발급 성공:",
        codeResult.connectionCode
      );
      setConnectionCode(codeResult.connectionCode);

      console.log("🔄 2단계: 연결 로그인 시작");
      setCurrentStep("connecting");

      // 2단계: 연결 로그인
      console.log("📋 connectionLoginMutation 호출 전...");
      const loginResult = await connectionLoginMutation.mutateAsync(
        codeResult.connectionCode
      );
      console.log("✅ 2단계 완료 - 연결 로그인 성공:", loginResult);

      console.log("🎉 전체 연결 프로세스 성공 완료");
      setCurrentStep("success");
    } catch (error: unknown) {
      console.error("❌ 연결 프로세스 실패:", error);
      console.error("📋 실패한 단계:", currentStep);
      console.error("📋 에러 타입:", typeof error);
      if (error instanceof Error) {
        console.error("📋 에러 메시지:", error.message);
        console.error("📋 에러 스택:", error.stack);
      }
      setCurrentStep("error");
      const errorMessage =
        error instanceof Error ? error.message : "연결 중 오류가 발생했습니다.";
      setError(errorMessage);
    }
  };

  return {
    currentStep,
    connectionCode,
    error,
    startConnectionProcess,
    isLoading: currentStep === "issuing" || currentStep === "connecting",
    isSuccess: currentStep === "success",
    isError: currentStep === "error",
  };
};
