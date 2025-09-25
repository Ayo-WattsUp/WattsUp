// app.js
require("dotenv").config();
// MongoDB 모델들 import (스키마 등록을 위해)
require('./models/mongodb/weather');
require('./models/mongodb/deviceEvent'); 
require('./models/mongodb/dailyOperation');
require('./models/mongodb/dailyPowerDelta');

const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieSession = require("cookie-session");
const logger = require("morgan");

const { connectDatabases } = require('./config/database');
const smartthingsRouter = require('./routes/smartthings');
const weatherRouter = require('./routes/weather');
const { initializeWeatherScheduler } = require('./schedulers/weatherScheduler');
const dailyAggregationRouter = require('./routes/dailyAggregation');
const authRouter = require('./routes/auth');

const port = process.env.PORT || 8080;
const server = express();


const corsOptions = {
    origin: [
        'https://j13a201a.p.ssafy.io',  // 프로덕션 프론트엔드
        'https://j13a201.p.ssafy.io',  // 프로덕션 프론트엔드
        'http://localhost:3000',        // 로컬 개발용
        'http://localhost:5173',        // Vite 개발 서버
        'http://127.0.0.1:3000',        // 로컬 개발용 (IP)
        'http://127.0.0.1:5173'         // Vite 개발 서버 (IP)
    ],
    credentials: true,  // 쿠키 전송 허용
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type', 
        'Authorization', 
        'X-Location-ID', 
        'X-Installed-App-ID',
        'Accept',
        'Origin',
        'X-Requested-With'
    ],
    exposedHeaders: ['Set-Cookie'],
    optionsSuccessStatus: 200  // IE11 등 구형 브라우저 지원
};

// Middleware 설정
server.use(cors(corsOptions));
// 프리플라이트 요청 처리
server.options('*', cors(corsOptions));
server.set("views", path.join(__dirname, "views"));
server.use(cookieSession({
    name: "session",
    keys: ["key1", "key2"],
}));
server.set("view engine", "ejs");
server.use(logger("dev"));
server.use(express.json());
server.use(express.urlencoded({ extended: false }));
server.use(express.static(path.join(__dirname, "public")));

// SSE 호환성을 위한 설정
server.use(function (req, res, next) {
    res.flush = function () {};
    next();
});

// SmartThings 라우터 연결
server.use('/smart', smartthingsRouter);
server.use('/smart/weather', weatherRouter);
server.use('/smart/daily', dailyAggregationRouter);
server.use('/smart/auth', authRouter);

// 서버 시작 함수
async function startServer() {
    try {
        // 1. 데이터베이스 연결
        console.log("🔌 데이터베이스 연결 시작...");
        await connectDatabases();
        console.log("✅ 데이터베이스 연결 완료");
        
        // 2. 날씨 스케줄러 초기화
        console.log("🕐 날씨 자동 업데이트 스케줄러 초기화 시작...");
        initializeWeatherScheduler();
        console.log("✅ 스케줄러 초기화 완료");
        
        // 3. 서버 시작
        server.listen(port, () => {
            console.log(`🚀 서버가 포트 ${port}에서 실행 중입니다.`);
            console.log(`📱 SmartThings webhook URL: http://localhost:${port}/smart`);
            console.log(`🌤️ 날씨 API: http://localhost:${port}/smart/weather`);
            console.log(`⏰ 날씨 자동 업데이트: 매일 00:00 KST`);
            
            // 환경변수 확인 로그
            if (process.env.WEATHER_UPDATE_ON_STARTUP === 'true') {
                console.log("🚀 앱 시작 시 날씨 데이터 업데이트가 5초 후 실행됩니다.");
            }
        });
        
    } catch (error) {
        console.error("❌ 서버 시작 실패:", error);
        process.exit(1);
    }
}

// graceful shutdown 처리
process.on('SIGINT', () => {
    console.log('\n🛑 서버 종료 신호 받음. Graceful shutdown 시작...');
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\n🛑 서버 종료 신호 받음. Graceful shutdown 시작...');
    process.exit(0);
});

// 서버 시작
startServer();