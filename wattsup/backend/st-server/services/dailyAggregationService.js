// services/dailyAggregationService.js
const DailyOperation = require('../models/mongodb/dailyOperation');
const DailyPowerDelta = require('../models/mongodb/dailyPowerDelta');
const DailyWeather = require('../models/mongodb/weather');
const DeviceEvent = require('../models/mongodb/deviceEvent');
const { User, Device } = require('../models/mysql');

// 카테고리 이름 변환 맵
const CATEGORY_MAP = {
    'Television': 'tv',
    'AirConditioner': 'air conditioner', 
    'Washer': 'washer',
    'Dryer': 'dryer'
};

// TV 평균 소비전력 (W)
const TV_AVERAGE_POWER = 150;

// --- 전날 데이터 집계 및 저장 함수 ---
async function aggregateAndSaveDailyData(daysAgo = 1) { // daysAgo 파라미터 추가 (기본값: 1)
    try {
        console.log(`📊 [DailyAggregation] ${daysAgo}일 전 데이터 집계 시작`);
        
        // 1. 집계 대상 날짜 계산 (한국시간 기준으로 정확히 계산)
        const now = new Date();
        
        // 현재 UTC 시간에서 한국시간(+9시간)으로 변환
        const nowKST = new Date(now.getTime() + (9 * 60 * 60 * 1000));
        
        // 'daysAgo'일 전 날짜 계산 (한국시간 기준)
        const targetDateKST = new Date(nowKST.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
        
        // 집계 대상 날짜의 UTC 자정을 저장용 timestamp로 사용
        const targetDate = new Date(Date.UTC(
            targetDateKST.getUTCFullYear(),
            targetDateKST.getUTCMonth(),
            targetDateKST.getUTCDate(),
            0, 0, 0, 0
        ));
        
        console.log(`📅 [DailyAggregation] 현재 시간 (UTC): ${now.toISOString()}`);
        console.log(`📅 [DailyAggregation] 현재 시간 (KST): ${nowKST.toISOString().replace('T', ' ').replace('.000Z', ' KST')}`);
        console.log(`📅 [DailyAggregation] 집계 대상 날짜: ${targetDateKST.toISOString().split('T')[0]} (KST 기준)`);
        console.log(`📅 [DailyAggregation] 저장될 timestamp (UTC): ${targetDate.toISOString()}`);
        
        // 2. 날씨 데이터 조회
        const weatherData = await DailyWeather.findOne({
            location: 'Seoul',
            date: {
                $gte: targetDate,
                $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000)
            }
        });
        
        if (!weatherData) {
            console.warn(`⚠️ [DailyAggregation] ${targetDate.toLocaleDateString('ko-KR')} 날씨 데이터를 찾을 수 없습니다.`);
        }
        
        // 3. 모든 사용자와 기기 데이터 조회 (필요한 필드만 선택)
        const users = await User.findAll({
            attributes: ['userId', 'locationId', 'householdMembers'],
            include: [{
                model: Device,
                required: true,
                attributes: ['deviceId', 'stDeviceId', 'deviceName', 'manufacturer', 'category', 'releaseYear']
            }]
        });
        
        console.log(`👥 [DailyAggregation] ${users.length}명의 사용자 데이터 처리 시작`);
        
        // 4. 가동여부 데이터 집계
        const operationData = await aggregateOperationData(targetDate, weatherData, users);
        
        // 5. 변화 전력량 데이터 집계
        const powerDeltaData = await aggregatePowerDeltaData(targetDate, users);
        
        // 6. MongoDB에 저장
        await saveDailyData(operationData, powerDeltaData);
        
        console.log(`✅ [DailyAggregation] ${daysAgo}일 전 데이터 집계 완료`);
        
        return {
            success: true,
            date: targetDate.toLocaleDateString('ko-KR'),
            dateUTC: targetDate.toISOString().split('T')[0],
            usersProcessed: users.length,
            devicesProcessed: users.reduce((total, user) => total + user.Devices.length, 0)
        };
        
    } catch (error) {
        console.error('❌ [DailyAggregation] 데이터 집계 중 오류:', error);
        throw error;
    }
}

// --- 가동여부 데이터 집계 ---
async function aggregateOperationData(targetDate, weatherData, users) {
    console.log("🔄 [DailyAggregation] 가동여부 데이터 집계 시작");
    
    const houses = [];
    
    for (const user of users) {
        console.log(`🏠 [DailyAggregation] 사용자 처리: ${user.locationId} (${user.Devices.length}개 기기)`);
        
        // houseType 계산
        const houseType = getHouseType(user.householdMembers);
        
        const appliances = [];
        
        for (const device of user.Devices) {
            const categoryName = CATEGORY_MAP[device.category] || device.category.toLowerCase();
            
            console.log(`⚡ [DailyAggregation] 기기 처리: ${device.deviceName} (${categoryName})`);
            
            // 해당 기기의 전날 이벤트 데이터 조회
            const startOfDay = new Date(targetDate);
            const endOfDay = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000);
            
            const deviceEvents = await DeviceEvent.find({
                deviceId: device.deviceId,
                timestamp: {
                    $gte: startOfDay,
                    $lt: endOfDay
                }
            }).sort({ timestamp: 1 });
            
            // 시간별 가동여부 계산
            const activeInactive = await calculateHourlyActivity(deviceEvents, categoryName);
            
            // 총 전력 사용량 계산
            const powerConsumption = await calculateDailyPowerConsumption(deviceEvents, categoryName, activeInactive);
            
            // 전력 효율 계산
            const energyEfficiency = calculateEnergyEfficiency(powerConsumption, activeInactive);
            
            appliances.push({
                name: categoryName,
                deviceId: device.stDeviceId,
                power_consumption: powerConsumption,
                energy_efficiency: energyEfficiency,
                active_inactive: activeInactive
            });
        }
        
        houses.push({
            houseId: user.locationId,
            houseType: houseType,
            appliances: appliances
        });
    }
    
    return {
        timestamp: targetDate,
        temperature: weatherData?.averageTemperature || 0,
        windchill: weatherData?.averageWindSpeed || 0,
        humidity: weatherData?.averageHumidity || 0,
        houses: houses
    };
}

// --- 변화 전력량 데이터 집계 ---
async function aggregatePowerDeltaData(targetDate, users) {
    console.log("🔄 [DailyAggregation] 변화 전력량 데이터 집계 시작");
    
    const houses = [];
    
    for (const user of users) {
        const appliances = [];
        
        for (const device of user.Devices) {
            const categoryName = CATEGORY_MAP[device.category] || device.category.toLowerCase();
            
            // 해당 기기의 전날 이벤트 데이터 조회
            const startOfDay = new Date(targetDate);
            const endOfDay = new Date(targetDate.getTime() + 24 * 60 * 60 * 1000);
            
            const deviceEvents = await DeviceEvent.find({
                deviceId: device.deviceId,
                timestamp: {
                    $gte: startOfDay,
                    $lt: endOfDay
                }
            }).sort({ timestamp: 1 });
            
            // 시간별 전력 변화량 계산
            const powerDelta = await calculateHourlyPowerDelta(deviceEvents, categoryName, startOfDay);
            
            appliances.push({
                name: categoryName,
                deviceId: device.stDeviceId,
                power_delta: powerDelta
            });
        }
        
        houses.push({
            houseId: user.locationId,
            appliances: appliances
        });
    }
    
    return {
        timestamp: targetDate,
        houses: houses
    };
}

// --- 유틸리티 함수들 ---
function getHouseType(householdMembers) {
    if (householdMembers === 1) return 0;
    if (householdMembers >= 2 && householdMembers <= 3) return 1;
    return 2; // 4인 이상
}

async function calculateHourlyActivity(deviceEvents, categoryName) {
    const activity = new Array(24).fill(0);
    
    // switch 이벤트들로 시간별 가동 상태 계산
    const switchEvents = deviceEvents.filter(event => event.eventType === 'switch');
    
    let currentState = false; // 초기 상태는 off
    
    for (let hour = 0; hour < 24; hour++) {
        // 해당 시간대의 switch 이벤트 확인
        const hourEvents = switchEvents.filter(event => {
            const eventHour = new Date(event.timestamp).getHours();
            return eventHour === hour;
        });
        
        // 해당 시간대에 switch 이벤트가 있으면 상태 변경
        for (const event of hourEvents) {
            currentState = event.eventData.value === 'on';
        }
        
        activity[hour] = currentState ? 1 : 0;
    }
    
    return activity;
}

async function calculateDailyPowerConsumption(deviceEvents, categoryName, activeInactive) {
    if (categoryName === 'tv') {
        // TV는 가동시간 기준으로 계산
        const activeHours = activeInactive.reduce((sum, active) => sum + active, 0);
        return activeHours * TV_AVERAGE_POWER; // Wh
    }
    
    // 다른 기기들은 powerConsumptionReport 이벤트 활용
    const powerEvents = deviceEvents.filter(event => event.eventType === 'powerConsumptionReport');
    
    if (powerEvents.length === 0) return 0;
    
    // 하루 시작과 끝의 energy 값 차이 계산
    const firstEvent = powerEvents[0];
    const lastEvent = powerEvents[powerEvents.length - 1];
    
    const startEnergy = firstEvent.eventData.powerData?.energy || 0;
    const endEnergy = lastEvent.eventData.powerData?.energy || 0;
    
    return Math.max(0, endEnergy - startEnergy);
}

function calculateEnergyEfficiency(powerConsumption, activeInactive) {
    const activeHours = activeInactive.reduce((sum, active) => sum + active, 0);
    
    if (activeHours === 0) return 0;
    
    // 전력 효율 = 전력 사용량 / 가동시간
    return Math.round(powerConsumption / activeHours * 100) / 100;
}

async function calculateHourlyPowerDelta(deviceEvents, categoryName, startOfDay) {
    const powerDelta = new Array(24).fill(0);
    
    if (categoryName === 'tv') {
        // TV는 switch 이벤트 기준으로 계산
        return await calculateTVPowerDelta(deviceEvents, startOfDay);
    }
    
    // 다른 기기들은 powerConsumptionReport 이벤트 활용
    const powerEvents = deviceEvents.filter(event => event.eventType === 'powerConsumptionReport');
    
    let previousEnergy = 0;
    
    // 전날 마지막 에너지 값을 기준으로 설정 (실제로는 DB에서 조회해야 함)
    if (powerEvents.length > 0) {
        previousEnergy = powerEvents[0].eventData.powerData?.energy || 0;
    }
    
    for (const event of powerEvents) {
        const eventHour = new Date(event.timestamp).getHours();
        const currentEnergy = event.eventData.powerData?.energy || 0;
        const deltaEnergy = event.eventData.powerData?.deltaEnergy || 0;
        
        if (deltaEnergy > 0) {
            powerDelta[eventHour] += deltaEnergy;
        }
    }
    
    return powerDelta;
}

async function calculateTVPowerDelta(deviceEvents, startOfDay) {
    const powerDelta = new Array(24).fill(0);
    const switchEvents = deviceEvents.filter(event => event.eventType === 'switch');
    
    let isOn = false;
    let onStartTime = null;
    
    for (const event of switchEvents) {
        const eventTime = new Date(event.timestamp);
        const isOnEvent = event.eventData.value === 'on';
        
        if (isOnEvent && !isOn) {
            // TV 켜짐
            isOn = true;
            onStartTime = eventTime;
        } else if (!isOnEvent && isOn) {
            // TV 꺼짐 - 사용시간 계산
            isOn = false;
            if (onStartTime) {
                const usageMinutes = (eventTime - onStartTime) / (1000 * 60);
                
                // 시간별로 사용량 분배
                let currentTime = new Date(onStartTime);
                let remainingMinutes = usageMinutes;
                
                while (remainingMinutes > 0 && currentTime < eventTime) {
                    const hour = currentTime.getHours();
                    const minutesInThisHour = Math.min(
                        remainingMinutes, 
                        60 - currentTime.getMinutes()
                    );
                    
                    const powerUsage = (TV_AVERAGE_POWER * minutesInThisHour) / 60; // Wh
                    powerDelta[hour] += Math.round(powerUsage);
                    
                    remainingMinutes -= minutesInThisHour;
                    currentTime = new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate(), hour + 1, 0, 0);
                }
            }
        }
    }
    
    return powerDelta;
}

async function saveDailyData(operationData, powerDeltaData) {
    console.log("💾 [DailyAggregation] MongoDB 저장 시작");
    
    // 가동여부 데이터 저장
    await DailyOperation.findOneAndUpdate(
        { timestamp: operationData.timestamp },
        operationData,
        { upsert: true, new: true }
    );
    
    // 변화 전력량 데이터 저장
    await DailyPowerDelta.findOneAndUpdate(
        { timestamp: powerDeltaData.timestamp },
        powerDeltaData,
        { upsert: true, new: true }
    );
    
    console.log("✅ [DailyAggregation] MongoDB 저장 완료");
}

module.exports = {
    aggregateAndSaveDailyData
};