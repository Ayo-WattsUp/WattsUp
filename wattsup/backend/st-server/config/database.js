// config/database.js
const { Sequelize } = require('sequelize');
const mongoose = require("mongoose");
const mysql = require('mysql2/promise'); // mysql2/promise를 직접 사용하기 위해 추가

// const sequelize = new Sequelize(
//     process.env.DB_NAME,
//     process.env.DB_USER,
//     process.env.DB_PASS, {
//         host: process.env.DB_HOST,
//         port: process.env.DB_PORT,
//         dialect: 'mysql',
//         dialectOptions: {
//             ssl: {
//                 require: true,
//                 rejectUnauthorized: false
//             }
//         }
//     }
// );

// ========== MySQL (Sequelize) 설정 ==========
const { DB_HOST, DB_PORT, DB_USER, DB_PASS, DB_NAME } = process.env; //MySQL 인스턴스 생성

const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
    host: DB_HOST,
    port: DB_PORT,
    dialect: 'mysql',
    logging: false,
});

// ========== MongoDB (Mongoose) 설정 ==========
const mongoUri = `mongodb://${process.env.MONGO_USER}:${process.env.MONGO_PASS}@${process.env.MONGO_HOST}:${process.env.MONGO_PORT}/${process.env.MONGO_DB_NAME}?authSource=admin`;


// ========== 데이터베이스 연결 함수 ==========
const connectDatabases = async () => {
    try {
        // ==== 로컬 환경 테스트 용(DB컨테이너만 띄웠을 때 실행, 초기 스키마 생성용) ====
        /*
        // DB 이름을 제외하고 먼저 연결을 시도
        const connection = await mysql.createConnection({ host: DB_HOST, port: DB_PORT, user: DB_USER, password: DB_PASS });
        // wattsup_db가 없으면 생성하는 쿼리 실행
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
        await connection.end();
        console.log(`MySQL 데이터베이스 '${DB_NAME}'가 준비되었습니다.`);
        */

        // MySQL 연결 및 동기화
        await sequelize.authenticate();
        // await sequelize.sync({ alter: true });
        await sequelize.sync({ force: true });
        console.log('MySQL 데이터베이스가 성공적으로 연결 및 동기화되었습니다.');

        // MongoDB 연결
        await mongoose.connect(mongoUri);
        console.log('MongoDB가 성공적으로 연결되었습니다.');
    } catch (error)
    {
        console.error('데이터베이스 연결에 실패했습니다:', error);
        process.exit(1); // 실패 시 프로세스 종료
    }
};

// sequelize 인스턴스와 연결 함수를 내보냅니다.
module.exports = {
    sequelize,
    connectDatabases,
};