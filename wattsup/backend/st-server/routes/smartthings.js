const express = require('express');
const { SmartApp } = require('@smartthings/smartapp');
const router = express.Router();

// SmartApp 인스턴스 생성
const smartApp = new SmartApp()
  .appId(process.env.SMARTTHINGS_APP_ID)
  .clientId(process.env.SMARTTHINGS_CLIENT_ID)
  .clientSecret(process.env.SMARTTHINGS_CLIENT_SECRET)
  .redirectUri(process.env.OAUTH_REDIRECT_URI)
  .enableEventLogging(2)
  .configureI18n()
  .page('mainPage', (context, page, configData) => {
    page
      .name('Watts Up Energy Monitor')
      .complete(true)
      .section('appliances', section => {
        section
          .name('가전기기 선택')
          .deviceSetting('refrigerators')
          .capabilities(['refrigeration'])
          .multiple(true)
          .name('냉장고');
        
        section
          .deviceSetting('airConditioners')
          .capabilities(['airConditionerMode', 'temperatureMeasurement'])
          .multiple(true)
          .name('에어컨');
        
        section
          .deviceSetting('washingMachines')
          .capabilities(['washingMachine'])
          .multiple(true)
          .name('세탁기');
        
        section
          .deviceSetting('dryers')
          .capabilities(['dryerMode'])
          .multiple(true)
          .name('건조기');
        
        section
          .deviceSetting('televisions')
          .capabilities(['switch', 'audioVolume'])
          .multiple(true)
          .name('TV');
      });
  })
  .installed(async (context, installData) => {
    console.log('SmartApp 설치됨:', installData);
    
    // 선택된 디바이스들에 대한 구독 설정
    await subscribeToDevices(context);
  })
  .updated(async (context, updateData) => {
    console.log('SmartApp 업데이트됨:', updateData);
    
    // 기존 구독 삭제 후 재구독
    await context.api.subscriptions.delete();
    await subscribeToDevices(context);
  })
  .subscribedEventHandler('deviceEvent', async (context, deviceEvent) => {
    console.log('디바이스 이벤트 수신:', deviceEvent);
    
    // 실시간 데이터 처리
    await handleDeviceEvent(deviceEvent);
  });

// 디바이스 구독 함수
async function subscribeToDevices(context) {
  const config = context.config;
  
  // 각 가전기기 타입별로 구독 설정
  const deviceTypes = ['refrigerators', 'airConditioners', 'washingMachines', 'dryers', 'televisions'];
  
  for (const deviceType of deviceTypes) {
    if (config[deviceType] && config[deviceType].length > 0) {
      // 전력 관련 capability 구독
      await context.api.subscriptions.subscribeToDevices(
        config[deviceType], 
        'powerMeter', 
        'power', 
        'deviceEvent'
      );
      
      // 에너지 소비량 구독
      await context.api.subscriptions.subscribeToDevices(
        config[deviceType], 
        'energyMeter', 
        'energy', 
        'deviceEvent'
      );
      
      // 디바이스 상태 변화 구독
      await context.api.subscriptions.subscribeToDevices(
        config[deviceType], 
        'switch', 
        'switch', 
        'deviceEvent'
      );
    }
  }
}

// 디바이스 이벤트 처리 함수
async function handleDeviceEvent(deviceEvent) {
  const eventData = {
    deviceId: deviceEvent.deviceId,
    capability: deviceEvent.capability,
    attribute: deviceEvent.attribute,
    value: deviceEvent.value,
    timestamp: new Date().toISOString(),
    locationId: deviceEvent.locationId
  };
  
  // 전력 소비 데이터인 경우 특별 처리
  if (deviceEvent.capability === 'powerMeter' || deviceEvent.capability === 'energyMeter') {
    console.log(`전력 데이터 수신: ${deviceEvent.deviceId} - ${deviceEvent.value}`);
    
    // 여기서 데이터베이스에 저장하거나 다른 서비스로 전송
    // await savePowerConsumptionData(eventData);
  }
  
  // 실시간 이벤트를 클라이언트에 전송 (SSE 등 사용)
  // await broadcastToClients(eventData);
}

// SmartThings 웹훅 엔드포인트
router.post('/callback', (req, res) => {
  smartApp.handleHttpCallback(req, res);
});

module.exports = router;
