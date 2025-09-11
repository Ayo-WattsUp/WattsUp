# Node 20 (alpine) 권장
FROM node:20-alpine

WORKDIR /app

# 의존성 설치
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# 앱 복사
COPY . .

ENV NODE_ENV=production \
    PORT=8083 \
    TZ=Asia/Seoul

EXPOSE 8083
CMD ["node", "server.js"]
