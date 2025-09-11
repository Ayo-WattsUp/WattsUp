# 1) Build stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# 2) Runtime stage
FROM node:20-alpine
WORKDIR /app
# timezone (옵션)
RUN apk add --no-cache tzdata && cp /usr/share/zoneinfo/Asia/Seoul /etc/localtime
ENV NODE_ENV=production
COPY --from=build /app /app
EXPOSE 8083
CMD ["node", "server.js"]
