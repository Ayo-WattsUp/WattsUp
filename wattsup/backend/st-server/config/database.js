// config/database.js
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASS, {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        dialect: 'mysql',
        dialectOptions: {
            ssl: {
                require: true,
                rejectUnauthorized: false
            }
        }
    }
);

// 모델 정의
const User = require('../models/user')(sequelize);
const House = require('../models/house')(sequelize);
const HouseMember = require('../models/house-member')(sequelize);
const StConnection = require('../models/st-connection')(sequelize);

// 관계 설정 (Associations)
// 1. User와 House (N:M, through HouseMember) - 여러 유저가 여러 가구에 속함
User.belongsToMany(House, { through: HouseMember, foreignKey: 'user_id' });
House.belongsToMany(User, { through: HouseMember, foreignKey: 'house_id' });

// 2. Household와 StConnection (1:1) - 한 가구는 하나의 ST 연결(토큰)을 가짐
//    StConnection이 House에 종속되도록 변경합니다. StConnection 테이블에 'house_id' FK가 생성됩니다.
House.hasOne(StConnection, { foreignKey: 'house_id' });
StConnection.belongsTo(House, { foreignKey: 'house_id' });

module.exports = {
    sequelize,
    User,
    House,
    HouseMember,
    StConnection
};