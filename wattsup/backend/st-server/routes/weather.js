const express = require('express');
const router = express.Router();

// 서비스 및 스케줄러 import
const {
    getAndSaveThreeDaysWeatherData,
    getTodayWeatherAverage,
    getSavedWeatherData
} = require('../services/weatherService');

// 날씨 함수 테스트용
router.get("/weather", async (req, res) => {
    const weather = await getTodayWeatherAverage();
    res.send(weather);
});

// 새로운 3일치 날씨 업데이트 엔드포인트
router.post("/weather/update", async (req, res) => {
    try {
        console.log("🔄 [WeatherAPI] 수동 날씨 업데이트 요청");
        
        const result = await getAndSaveThreeDaysWeatherData();
        
        res.json({
            success: true,
            message: "3일간 날씨 데이터 업데이트 완료",
            data: result
        });
        
    } catch (error) {
        console.error("❌ [WeatherAPI] 수동 날씨 업데이트 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 저장된 날씨 데이터 조회 엔드포인트
router.get("/weather/saved", async (req, res) => {
    try {
        const { days = 7 } = req.query;
        console.log(`📊 [WeatherAPI] 저장된 날씨 데이터 조회 요청 (${days}일)`);
        
        const savedData = await getSavedWeatherData(parseInt(days));
        
        res.json({
            success: true,
            count: savedData.length,
            data: savedData
        });
        
    } catch (error) {
        console.error("❌ [WeatherAPI] 저장된 날씨 데이터 조회 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;