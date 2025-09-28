# 1단계: Build stage
FROM node:20-alpine AS builder

# --- 환경변수 빌드 인자 정의 ---
ARG VITE_AWS_ACCESS_KEY_ID
ARG VITE_AWS_SECRET_ACCESS_KEY
ARG VITE_AWS_REGION
ARG VITE_S3_BUCKET_NAME

# ARG → ENV (vite는 VITE_ 접두사가 있어야 반영됨)
ENV VITE_AWS_ACCESS_KEY_ID=$VITE_AWS_ACCESS_KEY_ID
ENV VITE_AWS_SECRET_ACCESS_KEY=$VITE_AWS_SECRET_ACCESS_KEY
ENV VITE_AWS_REGION=$VITE_AWS_REGION
ENV VITE_S3_BUCKET_NAME=$VITE_S3_BUCKET_NAME

WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2단계: Runtime stage (nginx)
FROM nginx:alpine

# (선택) SPA 라우팅 위해 nginx 설정 덮어쓰기
COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
