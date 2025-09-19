// models/house-member.js
const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
    return sequelize.define('HouseMember', {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },
        role: {
            type: DataTypes.STRING(50),
            allowNull: false,
            defaultValue: 'MEMBER' // OWNER, MEMBER
        }
        // user_id, household_id 는 관계 설정으로 자동 생성됩니다.
    }, {
        tableName: 'house_members',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
};