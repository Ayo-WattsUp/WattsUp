// models/household.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('House', {
        house_id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        house_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        st_location_id: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        }
        // st_connection_id 는 관계 설정으로 자동 생성됩니다.
    }, {
        tableName: 'houses',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};