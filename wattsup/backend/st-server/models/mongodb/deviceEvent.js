// models/DeviceEvent.js
const mongoose = require("mongoose");

const deviceEventSchema = new mongoose.Schema({
    // MySQL 'devices' 테이블의 st_device_id를 참조
    deviceId: { type: Number, required: true, index: true }, 
    
    //이벤트의 timestamp를 저장
    timestamp: { type: Date, required: true, index: true },

    eventType: { 
        type: String, 
        required: true,
        enum: ['switch', 'powerConsumptionReport']
    },
    
    // 이벤트 타입에 따라 다른 데이터를 유연하게 저장 (보통 이벤트의 value 필드를 저장)
    eventData: { type: mongoose.Schema.Types.Mixed, required: true },
});

const DeviceEvent = mongoose.model('DeviceEvent', deviceEventSchema);

module.exports = DeviceEvent;