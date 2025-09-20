import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // API 요청을 프록시로 우회
      '/api': {
        target: 'https://j13a201.p.ssafy.io',
        changeOrigin: true,
        secure: true,
      },
      '/analytics': {
        target: 'https://j13a201.p.ssafy.io',
        changeOrigin: true,
        secure: true,
      }
    }
  },
  build: {
    // ../dist (wattsup)경로에 빌드 결과 저장 -> dist (wattsup/frontend)
    outDir: "dist",
    rollupOptions: {
      input: {
        main: "./index.html",
      },
    },
  },
});
