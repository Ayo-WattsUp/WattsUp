// models/DeviceEvent.js
const mongoose = require("mongoose");

const deviceEventSchema = new mongoose.Schema({
    stDeviceId: { type: String, required: true, index: true },
    locationId: { type: String, required: true, index: true },
    timestamp: { type: Date, default: Date.now },
    
    // 기기 전원 및 상태 정보
    power: { type: String, enum: ['on', 'off'] },
    machineState: { type: String },
    jobState: { type: String },

    // 소비 전력 정보
    powerConsumption: {
        power: { type: Number, default: 0 },
        energy: { type: Number, default: 0 },
        deltaEnergy: { type: Number, default: 0 },
    },
    
    // 추가 정보
    weatherInfo: {
        city: { type: String, default: 'Seoul' },
        temperature: { type: Number },
        condition: { type: String },
    },
    householdMembers: { type: Number },
});

const DeviceEvent = mongoose.model('DeviceEvent', deviceEventSchema);

module.exports = DeviceEvent;