// models/st-connection.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('StConnection', {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        installed_app_id: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        },
        context: {
            type: DataTypes.TEXT('long'),
            allowNull: false
        }
        // user_id 는 관계 설정으로 자동 생성됩니다.
    }, {
        tableName: 'st_connections',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};