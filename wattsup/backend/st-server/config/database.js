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
// 1. User와 StConnection (1:N) - 한 명의 유저가 여러 ST 연결을 생성할 수 있음 (소유자)
User.hasMany(StConnection, { foreignKey: 'user_id' });
StConnection.belongsTo(User, { foreignKey: 'user_id' });

// 2. Household와 StConnection (1:1) - 한 가구는 하나의 ST 연결(토큰)을 가짐
StConnection.hasOne(House, { foreignKey: 'st_connection_id' });
House.belongsTo(StConnection, { foreignKey: 'st_connection_id' });

// 3. User와 Household (N:M, through HouseholdMember) - 여러 유저가 여러 가구에 속함
User.belongsToMany(House, { through: HouseMember, foreignKey: 'user_id' });
House.belongsToMany(User, { through: HouseMember, foreignKey: 'house_id' });

module.exports = {
    sequelize,
    User,
    House,
    HouseMember,
    StConnection
};