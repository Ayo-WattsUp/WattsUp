import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // API 요청을 프록시로 우회
      "/api": {
        target: "https://j13a201.p.ssafy.io",
        changeOrigin: true,
        secure: true,
        configure: (proxy, _options) => {
          proxy.on("proxyReq", (_proxyReq, req, _res) => {
            console.log(
              "🚀 Proxying request:",
              req.method,
              req.url,
              "→",
              "https://j13a201.p.ssafy.io" + req.url
            );
          });
        },
      },
      "/analytics": {
        target: "https://j13a201.p.ssafy.io",
        changeOrigin: true,
        secure: true,
        configure: (proxy, _options) => {
          proxy.on("proxyReq", (_proxyReq, req, _res) => {
            console.log(
              "📊 Proxying analytics:",
              req.method,
              req.url,
              "→",
              "https://j13a201.p.ssafy.io" + req.url
            );
          });
        },
      },
      // SmartThings API 프록시 설정
      "/smart": {
        target: "https://j13a201.p.ssafy.io:8080", // st-server 포트
        changeOrigin: true,
        secure: true,
        configure: (proxy, _options) => {
          proxy.on("proxyReq", (_proxyReq, req, _res) => {
            console.log(
              "🔌 Proxying SmartThings:",
              req.method,
              req.url,
              "→",
              "https://j13a201.p.ssafy.io:8080" + req.url
            );
          });
        },
      },
    },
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
