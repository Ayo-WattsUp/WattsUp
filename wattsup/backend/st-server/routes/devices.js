const express = require('express');
const { SmartThingsApi } = require('@smartthings/core-sdk');
const router = express.Router();

// SmartThings API 클라이언트 초기화 (토큰은 OAuth를 통해 획득)
function getSmartThingsClient(accessToken) {
  return new SmartThingsApi(new BearerTokenAuthenticator(accessToken));
}

// 등록된 디바이스 목록 조회
router.get('/', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '');
    if (!accessToken) {
      return res.status(401).json({ error: 'Access token required' });
    }
    
    const client = getSmartThingsClient(accessToken);
    const devices = await client.devices.list();
    
    // 전력 모니터링 가능한 디바이스 필터링
    const monitorableDevices = devices.items.filter(device => {
      const capabilities = device.components?.[0]?.capabilities || [];
      return capabilities.some(cap => 
        ['powerMeter', 'energyMeter', 'switch'].includes(cap.id)
      );
    });
    
    res.json({
      devices: monitorableDevices,
      total: monitorableDevices.length
    });
  } catch (error) {
    console.error('디바이스 목록 조회 오류:', error);
    res.status(500).json({ error: 'Failed to fetch devices' });
  }
});

// 특정 디바이스 상태 조회
router.get('/:deviceId/status', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '');
    const { deviceId } = req.params;
    
    const client = getSmartThingsClient(accessToken);
    const deviceStatus = await client.devices.getStatus(deviceId);
    
    res.json(deviceStatus);
  } catch (error) {
    console.error('디바이스 상태 조회 오류:', error);
    res.status(500).json({ error: 'Failed to fetch device status' });
  }
});

// 디바이스 전력 소비 데이터 조회
router.get('/:deviceId/power', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '');
    const { deviceId } = req.params;
    
    const client = getSmartThingsClient(accessToken);
    const deviceStatus = await client.devices.getStatus(deviceId);
    
    // 전력 관련 데이터 추출
    const powerData = {
      currentPower: deviceStatus.components?.main?.powerMeter?.power?.value || 0,
      energy: deviceStatus.components?.main?.energyMeter?.energy?.value || 0,
      powerUnit: deviceStatus.components?.main?.powerMeter?.power?.unit || 'W',
      energyUnit: deviceStatus.components?.main?.energyMeter?.energy?.unit || 'kWh',
      timestamp: new Date().toISOString()
    };
    
    res.json(powerData);
  } catch (error) {
    console.error('전력 데이터 조회 오류:', error);
    res.status(500).json({ error: 'Failed to fetch power data' });
  }
});

module.exports = router;
