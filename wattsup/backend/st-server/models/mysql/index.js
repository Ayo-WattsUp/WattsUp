// models/index.js
const { DataTypes } = require("sequelize");
const { sequelize } = require("../../config/database"); // config/database.js에서 sequelize 인스턴스 가져오기

// User 모델 정의
const User = sequelize.define('User', {
    userId: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        field: 'user_id'
    },
    locationId: {
        type: DataTypes.STRING(255),
        unique: true,
        allowNull: false,
        field: 'location_id' // 실제 DB 컬럼명
    },
    nickname: {
        type: DataTypes.STRING(100),
        allowNull: true,
    },
    profileImageUrl: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'profile_img_url'
    },
    householdMembers: {
        type: DataTypes.INTEGER,
        allowNull: true, // 초기에는 null일 수 있으므로 true로 설정
        field: 'household_members'
    },
    stAccessToken: {
        type: DataTypes.STRING(2048),
        allowNull: false,
        field: 'st_access_token'
    },
    stRefreshToken: {
        type: DataTypes.STRING(2048),
        allowNull: false,
        field: 'st_refresh_token'
    },
    connectionCode: {
        type: DataTypes.STRING(10),
        unique: true,
        allowNull: false,
        field: 'connection_code'
    },
}, {
    timestamps: true,
    underscored: true,
    tableName: 'users'
});

// Device 모델 정의
const Device = sequelize.define('Device', {
    deviceId: {
        type: DataTypes.BIGINT,
        autoIncrement: true,
        primaryKey: true,
        field: 'device_id'
    },
    productId: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: 'product_id'
    },
    stDeviceId: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'st_device_id'
    },
    deviceName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'device_name'
    },
    modelName: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'model_name'
    },
    manufacturer: {
        type: DataTypes.STRING(100),
        allowNull: true,
    },
    category: {
        type: DataTypes.STRING(100),
        allowNull: true,
        field: 'category'
    },
    releaseYear: {
        type: DataTypes.BIGINT,
        allowNull: true,
        field: 'release_year'
    },
}, {
    timestamps: true,
    underscored: true,
    tableName: 'devices'
});

// 관계 설정
User.hasMany(Device, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Device.belongsTo(User, { foreignKey: 'user_id' });

// 모델들을 내보냅니다.
module.exports = { User, Device };