import { useMutation } from "@tanstack/react-query";
import { connectionApi } from "../../infrastructure/api/connectionApi";
import { useState } from "react";

/**
 * 연결 코드 발급 훅
 */
export const useIssueConnectionCode = () => {
  return useMutation({
    mutationFn: (locationId: string) => connectionApi.issueConnectionCode(locationId),
    onSuccess: (data) => {
      console.log("🎉 연결 코드 발급 완료:", data.connectionCode);
    },
    onError: (error) => {
      console.error("❌ 연결 코드 발급 실패:", error);
    },
  });
};

/**
 * 연결 로그인 훅
 */
export const useConnectionLogin = () => {
  return useMutation({
    mutationFn: (connectionCode: string) => connectionApi.connectionLogin(connectionCode),
    onSuccess: (data) => {
      console.log("🎉 연결 로그인 완료:", data.data.cookieSet);
      // 성공 시 페이지 새로고침으로 인증 상태 업데이트
      if (data.data.cookieSet) {
        console.log("🔄 인증 쿠키가 설정되었습니다. 페이지를 새로고침합니다.");
        window.location.href = '/'; // 메인 페이지로 이동
      }
    },
    onError: (error) => {
      console.error("❌ 연결 로그인 실패:", error);
    },
  });
};

/**
 * 연결 프로세스 통합 관리 훅
 */
export const useConnectionProcess = () => {
  const [currentStep, setCurrentStep] = useState<'idle' | 'issuing' | 'connecting' | 'success' | 'error'>('idle');
  const [connectionCode, setConnectionCode] = useState<string>('');
  const [error, setError] = useState<string>('');

  const issueCodeMutation = useIssueConnectionCode();
  const connectionLoginMutation = useConnectionLogin();

  const startConnectionProcess = async (locationId: string) => {
    try {
      setCurrentStep('issuing');
      setError('');

      console.log("🔄 연결 프로세스 시작:", locationId);

      // 1단계: 연결 코드 발급
      const codeResult = await issueCodeMutation.mutateAsync(locationId);
      setConnectionCode(codeResult.connectionCode);

      setCurrentStep('connecting');

      // 2단계: 연결 로그인
      await connectionLoginMutation.mutateAsync(codeResult.connectionCode);

      setCurrentStep('success');

    } catch (error: unknown) {
      console.error("❌ 연결 프로세스 실패:", error);
      setCurrentStep('error');
      const errorMessage = error instanceof Error ? error.message : '연결 중 오류가 발생했습니다.';
      setError(errorMessage);
    }
  };

  return {
    currentStep,
    connectionCode,
    error,
    startConnectionProcess,
    isLoading: currentStep === 'issuing' || currentStep === 'connecting',
    isSuccess: currentStep === 'success',
    isError: currentStep === 'error',
  };
};