// models/mongodb/dailyPowerDelta.js
const mongoose = require("mongoose");

// 하루 변화 전력량 데이터 스키마
const dailyPowerDeltaSchema = new mongoose.Schema({
    timestamp: { 
        type: Date, 
        required: true,
        comment: "해당 날짜 (전날 데이터)"
    },
    houses: [{
        houseId: {
            type: String,
            required: true,
            comment: "사용자의 location_id"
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
            power_delta: [{
                type: Number,
                default: 0,
                comment: "0시부터 23시까지 시간별 변화 전력량"
            }]
        }]
    }]
}, {
    timestamps: true,
    collection: 'daily_power_deltas'
});

// 날짜별 고유 인덱스
dailyPowerDeltaSchema.index({ timestamp: 1 }, { unique: true });

const DailyPowerDelta = mongoose.model('DailyPowerDelta', dailyPowerDeltaSchema);

module.exports = DailyPowerDelta;