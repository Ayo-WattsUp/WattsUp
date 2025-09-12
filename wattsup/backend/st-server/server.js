require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieSession = require("cookie-session");
const logger = require("morgan");
const bodyParser = require("body-parser");
const encodeUrl = require("encodeurl");
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");

const port = process.env.PORT || 3000;
const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const apiUrl = process.env.API_URL || "https://api.smartthings.com";
const redirectUri = `${serverUrl}/oauth/callback`;
const scope = encodeUrl("r:locations:* r:devices:*"); // 제어 권한 제거
const contextStore = new FileContextStore("data");
const userSSEStreams = new Map();
let globalSSE;

// 모니터링할 장치 카테고리 정의
const TARGET_DEVICE_CATEGORIES = [
  "AirConditioner", 
  "Refrigerator", 
  "Television", 
  "WashingMachine", 
  "Dryer"
];

// 장치별 이미지 매핑
const DEVICE_IMAGES = {
  "AirConditioner": "https://example.com/images/airconditioner.png",
  "Refrigerator": "https://example.com/images/refrigerator.png", 
  "Television": "https://example.com/images/tv.png",
  "WashingMachine": "https://example.com/images/washingmachine.png",
  "Dryer": "https://example.com/images/dryer.png"
};

const smartApp = new SmartApp()
  .appId(appId)
  .clientId(clientId)
  .clientSecret(clientSecret)
  .contextStore(contextStore)
  .redirectUri(redirectUri)
  
  // 전력 소비량 이벤트 핸들러
  .subscribedEventHandler("powerMeterHandler", async (ctx, event) => {
    console.log(`Power consumption change: ${event.deviceId} - ${event.value}W`);
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      globalSSE = sse;
      
      if (sse && event.locationId == ctx.locationId) {
        try {
          // 장치 정보 조회
          const device = await ctx.api.devices.get(event.deviceId);
          
          sse.send({
            type: 'powerUpdate',
            event: event,
            deviceId: event.deviceId,
            deviceLabel: device.label,
            category: device.components[0].categories[0].name,
            powerConsumption: event.value,
            unit: event.unit || 'W',
            timestamp: new Date().toISOString()
          });
        } catch (e) {
          console.log('Power event error:', e.message);
        }
        
        console.log(`POWER EVENT ${event.deviceId}: ${event.value}W`);
      }
    }
  })
  
  // 에너지 누적량 이벤트 핸들러
  .subscribedEventHandler("energyMeterHandler", async (ctx, event) => {
    console.log(`Energy consumption change: ${event.deviceId} - ${event.value}kWh`);
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      globalSSE = sse;
      
      if (sse && event.locationId == ctx.locationId) {
        try {
          const device = await ctx.api.devices.get(event.deviceId);
          
          sse.send({
            type: 'energyUpdate', 
            event: event,
            deviceId: event.deviceId,
            deviceLabel: device.label,
            category: device.components[0].categories[0].name,
            energyConsumption: event.value,
            unit: event.unit || 'kWh',
            timestamp: new Date().toISOString()
          });
        } catch (e) {
          console.log('Energy event error:', e.message);
        }
        
        console.log(`ENERGY EVENT ${event.deviceId}: ${event.value}kWh`);
      }
    }
  })
  
  // 전압 측정 이벤트 핸들러
  .subscribedEventHandler("voltageHandler", async (ctx, event) => {
    console.log(`Voltage change: ${event.deviceId} - ${event.value}V`);
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      
      if (sse && event.locationId == ctx.locationId) {
        try {
          const device = await ctx.api.devices.get(event.deviceId);
          
          sse.send({
            type: 'voltageUpdate',
            event: event,
            deviceId: event.deviceId,
            deviceLabel: device.label,
            voltage: event.value,
            unit: event.unit || 'V',
            timestamp: new Date().toISOString()
          });
        } catch (e) {
          console.log('Voltage event error:', e.message);
        }
      }
    }
  })
  
  // 전류 측정 이벤트 핸들러  
  .subscribedEventHandler("currentHandler", async (ctx, event) => {
    console.log(`Current change: ${event.deviceId} - ${event.value}A`);
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      
      if (sse && event.locationId == ctx.locationId) {
        try {
          const device = await ctx.api.devices.get(event.deviceId);
          
          sse.send({
            type: 'currentUpdate',
            event: event, 
            deviceId: event.deviceId,
            deviceLabel: device.label,
            current: event.value,
            unit: event.unit || 'A',
            timestamp: new Date().toISOString()
          });
        } catch (e) {
          console.log('Current event error:', e.message);
        }
      }
    }
  })
  
  // 장치 상태 변경 이벤트 핸들러 (on/off 등)
  .subscribedEventHandler("deviceStatusHandler", async (ctx, event) => {
    console.log(`Device status change: ${event.deviceId} - ${event.value}`);
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      
      if (sse && event.locationId == ctx.locationId) {
        try {
          const device = await ctx.api.devices.get(event.deviceId);
          
          sse.send({
            type: 'statusUpdate',
            event: event,
            deviceId: event.deviceId,
            deviceLabel: device.label,
            category: device.components[0].categories[0].name,
            status: event.value,
            capability: event.capability,
            attribute: event.attribute,
            timestamp: new Date().toISOString()
          });
        } catch (e) {
          console.log('Status event error:', e.message);
        }
        
        console.log(`STATUS EVENT ${event.deviceId}.${event.capability}.${event.attribute}: ${event.value}`);
      }
    }
  });

/*
 * Webserver setup
 */
const server = express();

server.use(cors());
server.set("views", path.join(__dirname, "views"));
server.use(cookieSession({
    name: "session",
    keys: ["key1", "key2"],
  }));
server.set("view engine", "ejs");
server.use(logger("dev"));
server.use(express.json());
server.use(express.urlencoded({ extended: false }));
server.use(express.static(path.join(__dirname, "public")));

// SSE 호환성을 위한 설정
server.use(function (req, res, next) {
  res.flush = function () {};
  next();
});

// SmartThings 콜백 처리
server.post("/smart", async (req, res) => {
  console.log('=== SmartThings Request ===');
  console.log('Headers:', req.headers);
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  
  req.url = req.originalUrl;
  smartApp.handleHttpCallback(req, res);
});

/**
 * 전력 모니터링 대상 장치 목록 조회
 */
server.get("/smart/devices", async (req, res) => {
  const ctx = await smartApp.withContext(req.headers.installedappid);
  try {
    const deviceList = await ctx.api.devices.list();
    
    // 대상 장치만 필터링
    const targetDevices = deviceList.filter(device => {
      const category = device.components[0].categories[0].name;
      return TARGET_DEVICE_CATEGORIES.includes(category);
    });
    
    const ops = targetDevices.map(async (device) => {
      try {
        const health = await ctx.api.devices.getHealth(device.deviceId);
        const status = await ctx.api.devices.getStatus(device.deviceId);
        
        let deviceInfo = {
          deviceId: device.deviceId,
          label: device.label,
          category: device.components[0].categories[0].name,
          manufacturer: device.manufacturerName || 'Unknown',
          model: device.modelName || 'Unknown',
          health: health.state,
          img: DEVICE_IMAGES[device.components[0].categories[0].name] || '',
          capabilities: [],
          powerInfo: {
            currentPower: null,
            totalEnergy: null,
            voltage: null,
            current: null
          },
          lastUpdated: new Date().toISOString()
        };
        
        // 장치의 상태 정보에서 전력 관련 데이터 추출
        if (status.components.main) {
          const mainComponent = status.components.main;
          
          // 장치 기본 상태 (on/off 등)
          if (mainComponent.switch) {
            deviceInfo.status = mainComponent.switch.switch.value;
          }
          
          // 실시간 전력 소비량
          if (mainComponent.powerMeter) {
            deviceInfo.powerInfo.currentPower = {
              value: mainComponent.powerMeter.power.value,
              unit: mainComponent.powerMeter.power.unit || 'W'
            };
            deviceInfo.capabilities.push('powerMeter');
          }
          
          // 누적 에너지 소비량
          if (mainComponent.energyMeter) {
            deviceInfo.powerInfo.totalEnergy = {
              value: mainComponent.energyMeter.energy.value,
              unit: mainComponent.energyMeter.energy.unit || 'kWh'
            };
            deviceInfo.capabilities.push('energyMeter');
          }
          
          // 전압
          if (mainComponent.voltageMeasurement) {
            deviceInfo.powerInfo.voltage = {
              value: mainComponent.voltageMeasurement.voltage.value,
              unit: mainComponent.voltageMeasurement.voltage.unit || 'V'
            };
            deviceInfo.capabilities.push('voltageMeasurement');
          }
          
          // 전류
          if (mainComponent.currentMeasurement) {
            deviceInfo.powerInfo.current = {
              value: mainComponent.currentMeasurement.current.value,
              unit: mainComponent.currentMeasurement.current.unit || 'A'
            };
            deviceInfo.capabilities.push('currentMeasurement');
          }
          
          // 기타 장치별 특수 정보
          switch (deviceInfo.category) {
            case 'AirConditioner':
              if (mainComponent.temperatureMeasurement) {
                deviceInfo.temperature = mainComponent.temperatureMeasurement.temperature.value;
              }
              if (mainComponent.thermostatCoolingSetpoint) {
                deviceInfo.coolingSetpoint = mainComponent.thermostatCoolingSetpoint.coolingSetpoint.value;
              }
              break;
              
            case 'Refrigerator':
              if (mainComponent.temperatureMeasurement) {
                deviceInfo.temperature = mainComponent.temperatureMeasurement.temperature.value;
              }
              break;
              
            case 'WashingMachine':
            case 'Dryer':
              if (mainComponent.washerOperatingState) {
                deviceInfo.operatingState = mainComponent.washerOperatingState.machineState.value;
              }
              if (mainComponent.dryerOperatingState) {
                deviceInfo.operatingState = mainComponent.dryerOperatingState.machineState.value;
              }
              break;
              
            case 'Television':
              if (mainComponent.audioVolume) {
                deviceInfo.volume = mainComponent.audioVolume.volume.value;
              }
              if (mainComponent.tvChannel) {
                deviceInfo.channel = mainComponent.tvChannel.tvChannel.value;
              }
              break;
          }
        }
        
        return deviceInfo;
        
      } catch (error) {
        console.error(`Error processing device ${device.deviceId}:`, error);
        return {
          deviceId: device.deviceId,
          label: device.label,
          category: device.components[0].categories[0].name,
          error: error.message
        };
      }
    });

    const devices = await Promise.all(ops);
    
    res.send({
      installedAppId: req.headers.installedAppId,
      locationId: ctx.api.config.locationId,
      deviceCount: devices.length,
      devices: devices.sort((a, b) => a.label.localeCompare(b.label)),
      lastUpdated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Device list error:', error);
    res.status(500).send({
      error: error.message || 'Failed to retrieve devices',
      devices: []
    });
  }
});

/**
 * 특정 장치의 전력 정보 조회
 */
server.get("/smart/devices/:deviceId/power", async (req, res) => {
  const ctx = await smartApp.withContext(req.headers.installedappid);
  try {
    const deviceId = req.params.deviceId;
    const device = await ctx.api.devices.get(deviceId);
    const status = await ctx.api.devices.getStatus(deviceId);
    
    let powerData = {
      deviceId: deviceId,
      label: device.label,
      category: device.components[0].categories[0].name,
      timestamp: new Date().toISOString(),
      powerInfo: {}
    };
    
    if (status.components.main) {
      const main = status.components.main;
      
      if (main.powerMeter) {
        powerData.powerInfo.currentPower = {
          value: main.powerMeter.power.value,
          unit: main.powerMeter.power.unit || 'W'
        };
      }
      
      if (main.energyMeter) {
        powerData.powerInfo.totalEnergy = {
          value: main.energyMeter.energy.value,
          unit: main.energyMeter.energy.unit || 'kWh'
        };
      }
      
      if (main.voltageMeasurement) {
        powerData.powerInfo.voltage = {
          value: main.voltageMeasurement.voltage.value,
          unit: main.voltageMeasurement.voltage.unit || 'V'
        };
      }
      
      if (main.currentMeasurement) {
        powerData.powerInfo.current = {
          value: main.currentMeasurement.current.value,
          unit: main.currentMeasurement.current.unit || 'A'
        };
      }
    }
    
    res.send(powerData);
    
  } catch (error) {
    console.error('Power info error:', error);
    res.status(500).send({
      error: error.message || 'Failed to retrieve power information'
    });
  }
});

/*
 * OAuth 콜백 처리
 */
server.get("/smart/oauth/callback", async (req, res, next) => {
  try {
    const ctx = await smartApp.handleOAuthCallback(req);
    const location = await ctx.api.locations.get(ctx.locationId);

    req.session.smartThings = {
      locationId: ctx.locationId,
      locationName: location.name,
      installedAppId: ctx.installedAppId,
    };
    
    // SSE 스트림 생성
    const sse = new SSE();
    userSSEStreams.set(ctx.locationId, sse);
    
    // 기존 구독 삭제
    await ctx.api.subscriptions.delete();
    
    // 전력 관련 이벤트 구독
    await ctx.api.subscriptions.subscribeToCapability("powerMeter", "*", "powerMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("energyMeter", "*", "energyMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("voltageMeasurement", "*", "voltageHandler");
    await ctx.api.subscriptions.subscribeToCapability("currentMeasurement", "*", "currentHandler");
    
    // 기본 장치 상태 구독 (on/off 등)
    await ctx.api.subscriptions.subscribeToCapability("switch", "*", "deviceStatusHandler");
    await ctx.api.subscriptions.subscribeToCapability("washerOperatingState", "*", "deviceStatusHandler");
    await ctx.api.subscriptions.subscribeToCapability("dryerOperatingState", "*", "deviceStatusHandler");
    await ctx.api.subscriptions.subscribeToCapability("temperatureMeasurement", "*", "deviceStatusHandler");
    
    const url = `${serverUrl}/dashboard?authToken=${ctx.authToken}&installedAppId=${ctx.installedAppId}`;
    res.redirect(url);
    
  } catch (error) {
    next(error);
  }
});

/**
 * 실시간 이벤트 스트림
 */
server.get("/smart/events", (req, res) => {
  const userSSE = globalSSE;
  if (userSSE) {
    userSSE.init(req, res);
  } else {
    // 기본 SSE 스트림
    const sse = new SSE();
    sse.init(req, res);
  }
});

/**
 * 전력 사용량 통계 조회 (예시 - 실제로는 데이터베이스 연동 필요)
 */
server.get("/smart/power/statistics", async (req, res) => {
  // 실제 구현에서는 시계열 데이터베이스에서 조회
  res.send({
    message: "Power statistics endpoint - requires database integration",
    suggestion: "Implement with InfluxDB, TimescaleDB, or similar time-series database"
  });
});

server.use(bodyParser.json());
server.listen(port);
console.log(`\nPower Monitoring Server started on port ${port}`);
console.log(`Target URL: ${serverUrl}\n`);