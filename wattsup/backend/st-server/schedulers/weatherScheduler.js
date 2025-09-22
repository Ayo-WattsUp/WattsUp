const cron = require('node-cron');
const { getAndSaveThreeDaysWeatherData } = require('../services/weatherService');

// --- 자동 날씨 업데이트 스케줄러 ---
function initializeWeatherScheduler() {
    console.log("🕐 [WeatherScheduler] 날씨 자동 업데이트 스케줄러 초기화");

    const cronExpression = process.env.WEATHER_UPDATE_CRON || '0 0 * * *';
    
    // 매일 오전 00시에 날씨 데이터 업데이트
    const weatherUpdateJob = cron.schedule(cronExpression, async () => {
        console.log(`⏰ [WeatherScheduler] 정기 날씨 업데이트 시작 (${cronDescription})`);
        
        try {
            const result = await getAndSaveThreeDaysWedatherData();
            
            console.log("✅ [WeatherScheduler] 정기 날씨 업데이트 성공:", {
                processedDates: result.processedDates,
                successful: result.summary.successful,
                errors: result.summary.errors
            });
            
            
        } catch (error) {
            console.error("❌ [WeatherScheduler] 정기 날씨 업데이트 실패:", error);
        }
    }, {
        timezone: "Asia/Seoul"  // 한국 시간 기준
    });
    
    // 앱 시작 시 한 번 실행 (선택사항)
    const runOnStartup = process.env.WEATHER_UPDATE_ON_STARTUP === 'true';
    if (runOnStartup) {
        console.log("🚀 [WeatherScheduler] 앱 시작 시 날씨 데이터 업데이트 실행");
        setTimeout(async () => {
            try {
                await getAndSaveThreeDaysWeatherData();
                console.log("✅ [WeatherScheduler] 시작 시 날씨 업데이트 완료");
            } catch (error) {
                console.error("❌ [WeatherScheduler] 시작 시 날씨 업데이트 실패:", error);
            }
        }, 5000); // 5초 후 실행 (DB 연결 완료 대기)
    }
    
    console.log("✅ [WeatherScheduler] 스케줄러 설정 완료 - 매일 06:00 KST에 실행");
    return weatherUpdateJob;
}

module.exports = {
    initializeWeatherScheduler
};