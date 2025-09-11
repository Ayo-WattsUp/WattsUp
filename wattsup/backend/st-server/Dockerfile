# 베이스 이미지로 Node.js 18 버전을 사용
FROM node:18

# 작업 디렉토리 설정
WORKDIR /usr/src/app

# 의존성 설치를 위해 package.json과 package-lock.json을 먼저 복사
COPY package*.json ./
RUN npm install

# 소스 코드 전체 복사
COPY . .

# 서버 포트 8083번 노출
EXPOSE 8083

# 컨테이너 실행 시 서버 시작 명령어
CMD ["npm", "start"]