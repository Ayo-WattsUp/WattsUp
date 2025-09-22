// models/mongodb/dailyOperation.js
const mongoose = require("mongoose");

// 하루 가동여부 데이터 스키마
const dailyOperationSchema = new mongoose.Schema({
    timestamp: { 
        type: Date, 
        required: true,
        comment: "해당 날짜 (전날 데이터)"
    },
    temperature: {
        type: Number,
        required: true,
        comment: "해당일의 평균 기온"
    },
    windchill: {
        type: Number,
        required: true,
        comment: "해당일의 평균 풍속"
    },
    humidity: {
        type: Number,
        required: true,
        comment: "해당일의 평균 습도"
    },
    houses: [{
        houseId: {
            type: String,
            required: true,
            comment: "사용자의 location_id"
        },
        houseType: {
            type: Number,
            required: true,
            enum: [0, 1, 2],
            comment: "1인가구=0, 2~3인가구=1, 4인이상가구=2"
        },
        appliances: [{
            name: {
                type: String,
                required: true,
                enum: ['tv', 'air conditioner', 'washer', 'dryer'],
                comment: "기기 카테고리"
            },
            deviceId: {
                type: String,
                required: true,
                comment: "SmartThings device ID"
            },
            power_consumption: {
                type: Number,
                default: 0,
                comment: "하루 총 전력 사용량"
            },
            energy_efficiency: {
                type: Number,
                default: 0,
                comment: "전력 효율 (Wh/가동시간)"
            },
            active_inactive: [{
                type: Number,
                enum: [0, 1],
                comment: "0시부터 23시까지 시간별 가동여부"
            }]
        }]
    }]
}, {
    timestamps: true,
    collection: 'daily_operations'
});

// 날짜별 고유 인덱스
dailyOperationSchema.index({ timestamp: 1 }, { unique: true });

const DailyOperation = mongoose.model('DailyOperation', dailyOperationSchema);

module.exports = DailyOperation;