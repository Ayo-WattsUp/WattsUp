// models/mongodb/weather.js (수정된 스키마)
const mongoose = require("mongoose");

const dailyWeatherSchema = new mongoose.Schema({
    // 위치 정보 (일단 Seoul 고정, 나중에 확장 가능)
    location: { 
        type: String, 
        required: true,
        index: true
    },
    
    // 날짜 (UTC 자정 기준으로 저장, 복합 인덱스용)
    date: { 
        type: Date, 
        required: true,
        index: true
    },

    // 평균 날씨 정보
    averageTemperature: { 
        type: Number,
        required: true
    },
    averageHumidity: { 
        type: Number,
        required: true
    },
    averageWindSpeed: { 
        type: Number,
        required: true
    },
    
    // 추가 메타데이터
    dataPointCount: {
        type: Number,
        default: 0,
        comment: "평균 계산에 사용된 데이터 포인트 수"
    },
    
    lastUpdated: {
        type: Date,
        default: Date.now,
        comment: "마지막 업데이트 시간"
    }
}, {
    timestamps: true, // createdAt, updatedAt 자동 생성
    collection: 'daily_weather'
});

// 복합 인덱스: 같은 위치, 같은 날짜는 중복 방지
dailyWeatherSchema.index({ location: 1, date: 1 }, { unique: true });

// 날짜 기준 정렬을 위한 인덱스
dailyWeatherSchema.index({ date: -1 });

// 가상 필드: 한국 시간 표시
dailyWeatherSchema.virtual('localDateKST').get(function() {
    return new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(this.date);
});

// JSON 변환 시 가상 필드 포함
dailyWeatherSchema.set('toJSON', { virtuals: true });

const DailyWeather = mongoose.model('DailyWeather', dailyWeatherSchema);

module.exports = DailyWeather;