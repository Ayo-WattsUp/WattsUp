// app.js
require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieSession = require("cookie-session");
const logger = require("morgan");

const { connectDatabases } = require('./config/database');
const smartThingsRouter = require('./routes/smartthings');

const port = process.env.PORT || 8080;
const server = express();

// Middleware 설정
server.use(cors());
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
server.use('/smart', smartThingsRouter);

// 데이터베이스 연결 및 서버 시작
connectDatabases()
    .then(() => {
        console.log('Database connected successfully.');
        server.listen(port, () => {
            console.log(`\nPower Monitoring Server started on port ${port}`);
            console.log(`Target URL: ${process.env.SERVER_URL}\n`);
        });
    })
    .catch(err => {
        console.error('Unable to connect to the database:', err);
    });