// ... existing code ...

// ===== SmartThings OAuth 관련 목업 데이터 =====

// ST OAuth 콜백 응답 목업 데이터
export const mockSmartThingsOAuthCallbackResponse = {
  success: true,
  data: {
    authorizationCode: "mock-auth-code-12345",
    state: "mock-state-67890",
  },
};

// ST OAuth 콜백 실패 응답 목업 데이터
export const mockSmartThingsOAuthCallbackErrorResponse = {
  success: false,
  data: {
    authorizationCode: "",
    state: "",
  },
};

// ST OAuth 콜백 테스트용 다양한 시나리오
export const mockSmartThingsOAuthScenarios = {
  // 성공 시나리오
  success: {
    code: "success-code-123",
    state: "success-state-456",
    response: {
      success: true,
      data: {
        authorizationCode: "success-code-123",
        state: "success-state-456",
      },
    },
  },

  // state 없는 시나리오
  noState: {
    code: "no-state-code-789",
    state: undefined,
    response: {
      success: true,
      data: {
        authorizationCode: "no-state-code-789",
        state: "default-mock-state",
      },
    },
  },

  // 실패 시나리오
  failure: {
    code: "error-code-999",
    state: "error-state-999",
    response: {
      success: false,
      data: {
        authorizationCode: "",
        state: "",
      },
    },
  },
};

// ST OAuth 콜백 목업 함수
export const createMockSmartThingsCallbackResponse = (
  code: string,
  state?: string,
  shouldFail: boolean = false
) => {
  if (shouldFail) {
    return mockSmartThingsOAuthCallbackErrorResponse;
  }

  return {
    success: true,
    data: {
      authorizationCode: code,
      state: state || "default-mock-state",
    },
  };
};

// ST OAuth 콜백 지연 시뮬레이션 (실제 API 호출처럼)
export const simulateSmartThingsCallbackDelay = (ms: number = 1000) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};
