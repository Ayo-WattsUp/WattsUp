const axios = require('axios');
const DailyWeather = require('../models/mongodb/weather');

const weatherApiKey = process.env.WEATHER_API_KEY;

// 지역 별 위도, 경도
const locationData = {
    'Seoul': {
        lat: 37.5665,
        lon: 126.9780,
    },
};


// --- 3일간 날씨 데이터 조회 및 저장 함수 ---
async function getAndSaveThreeDaysWeatherData() {
    try {
        console.log("🌤️ [WeatherService] 3일간 날씨 데이터 조회 및 저장 시작");
        
        // 1. OpenWeatherMap API 호출
        const response = await axios.get(
            `https://api.openweathermap.org/data/2.5/forecast?lat=${locationData.Seoul.lat}&lon=${locationData.Seoul.lon}&units=metric&appid=${weatherApiKey}`
        );
        
        const weatherData = response.data;
        console.log(`📡 [WeatherService] API 응답 수신 - ${weatherData.list.length}개 데이터 포인트`);
        
        // 2. 현재 날짜 기준으로 3일간의 날짜 문자열 생성
        const today = new Date();
        const targetDates = [];
        
        for (let i = 0; i < 3; i++) {
            const targetDate = new Date(today);
            targetDate.setDate(today.getDate() + i);
            const dateString = targetDate.toISOString().split('T')[0]; // "YYYY-MM-DD"
            targetDates.push({
                dateString: dateString,
                dateObject: new Date(dateString + 'T00:00:00Z') // UTC 자정
            });
        }
        
        console.log(`📅 [WeatherService] 처리할 날짜들:`, targetDates.map(d => d.dateString));
        
        // 3. 날짜별로 데이터 그룹핑 및 평균 계산
        const dailyWeatherResults = [];
        
        for (const targetDate of targetDates) {
            console.log(`🔍 [WeatherService] ${targetDate.dateString} 데이터 처리 중...`);
            
            // 해당 날짜의 데이터만 필터링
            const dayData = weatherData.list.filter(item => {
                const itemDate = item.dt_txt.split(' ')[0];
                return itemDate === targetDate.dateString;
            });
            
            console.log(`📊 [WeatherService] ${targetDate.dateString}: ${dayData.length}개 데이터 포인트 발견`);
            
            if (dayData.length === 0) {
                console.warn(`⚠️ [WeatherService] ${targetDate.dateString}에 대한 데이터가 없습니다.`);
                continue;
            }
            
            // 평균값 계산
            const totals = dayData.reduce((acc, item) => {
                acc.temperature += item.main.temp;
                acc.humidity += item.main.humidity;
                acc.windSpeed += item.wind.speed;
                return acc;
            }, { temperature: 0, humidity: 0, windSpeed: 0 });
            
            const count = dayData.length;
            const averageData = {
                date: targetDate.dateObject,
                location: 'Seoul',
                averageTemperature: Math.round(totals.temperature / count * 10) / 10,
                averageHumidity: Math.round(totals.humidity / count),
                averageWindSpeed: Math.round(totals.windSpeed / count * 10) / 10,
                dataPointCount: count,
                rawDataSample: dayData[0] // 첫 번째 데이터 포인트를 샘플로 저장
            };
            
            console.log(`✅ [WeatherService] ${targetDate.dateString} 평균 계산 완료:`, {
                temp: averageData.averageTemperature + '°C',
                humidity: averageData.averageHumidity + '%',
                wind: averageData.averageWindSpeed + 'm/s',
                dataPoints: count
            });
            
            dailyWeatherResults.push(averageData);
        }
        
        // 4. MongoDB에 저장/업데이트 (upsert)
        console.log(`💾 [WeatherService] MongoDB 저장 시작 - ${dailyWeatherResults.length}일치 데이터`);
        
        const saveResults = [];
        for (const dayWeather of dailyWeatherResults) {
            try {
                // upsert: 같은 날짜/위치 데이터가 있으면 업데이트, 없으면 생성
                const result = await DailyWeather.findOneAndUpdate(
                    { 
                        location: dayWeather.location,
                        date: dayWeather.date
                    },
                    {
                        averageTemperature: dayWeather.averageTemperature,
                        averageHumidity: dayWeather.averageHumidity,
                        averageWindSpeed: dayWeather.averageWindSpeed,
                        dataPointCount: dayWeather.dataPointCount,
                        lastUpdated: new Date()
                    },
                    { 
                        upsert: true,  // 없으면 생성
                        new: true,     // 업데이트된 문서 반환
                        runValidators: true
                    }
                );
                
                const action = result.lastUpdated ? '업데이트' : '생성';
                console.log(`✅ [WeatherService] ${dayWeather.date.toISOString().split('T')[0]} 데이터 ${action} 완료`);
                
                saveResults.push({
                    date: dayWeather.date.toISOString().split('T')[0],
                    action: action,
                    temperature: dayWeather.averageTemperature,
                    humidity: dayWeather.averageHumidity,
                    windSpeed: dayWeather.averageWindSpeed
                });
                
            } catch (saveError) {
                console.error(`❌ [WeatherService] ${dayWeather.date.toISOString().split('T')[0]} 저장 실패:`, saveError);
                saveResults.push({
                    date: dayWeather.date.toISOString().split('T')[0],
                    action: 'error',
                    error: saveError.message
                });
            }
        }
        
        console.log(`🎉 [WeatherService] 3일간 날씨 데이터 처리 완료!`);
        
        return {
            success: true,
            processedDates: targetDates.map(d => d.dateString),
            results: saveResults,
            summary: {
                total: dailyWeatherResults.length,
                successful: saveResults.filter(r => r.action !== 'error').length,
                errors: saveResults.filter(r => r.action === 'error').length
            }
        };
        
    } catch (error) {
        console.error('❌ [WeatherService] 3일간 날씨 데이터 처리 중 심각한 오류:', error);
        throw error;
    }
}

// --- 기존 함수도 유지 (하위 호환성) ---
async function getTodayWeatherAverage() {
    console.log("🌤️ [WeatherService] 당일 날씨 조회 (레거시 함수)");
    
    try {
        // 3일 함수를 호출하고 오늘 데이터만 반환
        const threeDaysResult = await getAndSaveThreeDaysWeatherData();
        
        if (!threeDaysResult.success || threeDaysResult.results.length === 0) {
            throw new Error('3일 날씨 데이터 조회 실패');
        }
        
        // 오늘 날짜 (첫 번째) 결과만 반환
        const todayResult = threeDaysResult.results[0];
        
        return {
            date: todayResult.date,
            averageTemperature: todayResult.temperature,
            averageHumidity: todayResult.humidity,
            averageWindSpeed: todayResult.windSpeed,
            unit: {
                temperature: '°C',
                humidity: '%',
                windSpeed: 'm/s'
            }
        };
        
    } catch (error) {
        console.error('❌ [WeatherService] 당일 날씨 조회 실패:', error.message);
        throw error;
    }
}

// --- 저장된 날씨 데이터 조회 함수 ---
async function getSavedWeatherData(days = 3) {
    try {
        console.log(`🔍 [WeatherService] 저장된 날씨 데이터 조회 - 최근 ${days}일`);
        
        const savedData = await DailyWeather.find({
            location: 'Seoul'
        })
        .sort({ date: -1 })  // 최신 날짜부터
        .limit(days);
        
        console.log(`✅ [WeatherService] ${savedData.length}개 날씨 데이터 조회 완료`);
        
        return savedData.map(data => ({
            date: data.date.toISOString().split('T')[0],
            temperature: data.averageTemperature,
            humidity: data.averageHumidity,
            windSpeed: data.averageWindSpeed,
            lastUpdated: data.lastUpdated || data.updatedAt
        }));
        
    } catch (error) {
        console.error('❌ [WeatherService] 저장된 날씨 데이터 조회 실패:', error);
        throw error;
    }
}

module.exports = {
    getAndSaveThreeDaysWeatherData,
    getTodayWeatherAverage,
    getSavedWeatherData
};