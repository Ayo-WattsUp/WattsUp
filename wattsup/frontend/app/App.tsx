import "./app.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import AppLayout from "./presentation/components/templates/AppLayout";
import { ProtectedRoute } from "./presentation/components/templates/ProtectedRoute";
import { AuthGuard } from "./presentation/components/templates/AuthGuard";
import Home from "./presentation/pages/home/home";
import Appliances from "./presentation/pages/appliances/Appliances";
import ConsumptionPattern from "./presentation/pages/pattern/Pattern";
import UserInfo from "./presentation/pages/user-info/UserInfo";
import Login from "./presentation/pages/login/Login";
import HomeCode from "./presentation/pages/login/HomeCode";
import Notifications from "./presentation/pages/notifications/Notifications";
import Recommend from "./presentation/pages/recommend/Recommend";
import SavedRecommendation from "./presentation/pages/saved-recommendation/SavedRecommendation";
import OAuthCallback from "./presentation/pages/oauth/OAuthCallback";

// QueryClient 인스턴스 생성
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5분
      gcTime: 10 * 60 * 1000, // 10분
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* 게스트 전용 라우트 - 로그인 시 접근 시 / 로 리다이렉트 */}
          <Route
            path="/login"
            element={
              <AuthGuard requireAuth={false}>
                <Login />
              </AuthGuard>
            }
          />
          <Route
            path="/home-code"
            element={
              <AuthGuard requireAuth={false}>
                <HomeCode />
              </AuthGuard>
            }
          />
          <Route
            path="/oauth/callback"
            element={
              <AuthGuard requireAuth={false}>
                <OAuthCallback />
              </AuthGuard>
            }
          />

          {/* 보호된 라우트 - 로그인 필요 */}
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/recommend"
            element={
              <ProtectedRoute>
                <Recommend />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved-recommendation"
            element={
              <ProtectedRoute>
                <SavedRecommendation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Home />} />
            <Route path="appliances" element={<Appliances />} />
            <Route
              path="consumption-pattern"
              element={<ConsumptionPattern />}
            />
            <Route path="user-info" element={<UserInfo />} />
          </Route>
        </Routes>
      </BrowserRouter>
      {/* 개발 환경에서만 React Query DevTools 표시 */}
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}

export default App;
