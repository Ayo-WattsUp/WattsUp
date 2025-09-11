require('dotenv').config()
const express = require('express')
const cors = require('cors')
const SmartApp = require('@smartthings/smartapp')
const { FileContextStore } = require('@smartthings/file-context-store')
const SSE = require('express-sse')
const morgan = require('morgan')
const fs = require('fs')
const path = require('path')

const PORT = process.env.PORT || 8083
const CALLBACK_PATH = process.env.CALLBACK_PATH || '/api/smartthings/callback'
const CONTEXT_DIR = process.env.CONTEXT_DIR || path.resolve(__dirname, '.st-context')
const sse = new SSE()

// SmartApp 정의
const smartapp = new SmartApp()
  .enableEventLogging(2) // 개발 중 lifecycle payload 로깅 (배포시 낮추거나 제거)
  .contextStore(new FileContextStore(CONTEXT_DIR)) // 토큰/설치컨텍스트 저장
  // 설정 페이지: 모니터링할 기기 선택
  .page('mainPage', (context, page) => {
    page.section('devices', section => {
      section
        .deviceSetting('monitored')
        .capabilities(['switch','powerMeter','energyMeter','temperatureMeasurement','contactSensor','motionSensor'])
        .multiple(true)
        .permissions('r') // read 권한
    })
  })
  // 설치/업데이트 시 구독 생성 (와일드카드 capability/attribute로 모든 이벤트 수신)
  .installed(async (context) => {
    await context.api.subscriptions.delete()
    if (context.config.monitored) {
      await context.api.subscriptions.subscribeToDevices(context.config.monitored, '*', '*', 'onDeviceEvent')
    }
  })
  .updated(async (context) => {
    await context.api.subscriptions.delete()
    if (context.config.monitored) {
      await context.api.subscriptions.subscribeToDevices(context.config.monitored, '*', '*', 'onDeviceEvent')
    }
  })
  // 실시간 이벤트 핸들러 -> SSE로 브로드캐스트
  .subscribedEventHandler('onDeviceEvent', async (context, event) => {
    const payload = {
      installedAppId: context.installedAppId,
      deviceId: event.deviceId,
      componentId: event.componentId,
      capability: event.capability,
      attribute: event.attribute,
      value: event.value,
      stateChange: event.stateChange,
      locationId: context.locationId,
      ts: new Date().toISOString()
    }
    sse.send(payload, 'device-event')
  })

// Express 앱
const app = express()
app.use(cors())
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

// 1) SmartThings Webhook 콜백 (반드시 공개 HTTPS URL로 접근 가능해야 함)
app.post(CALLBACK_PATH, (req, res) => smartapp.handleHttpCallback(req, res))

// 2) 실시간 이벤트 SSE 스트림 (브라우저/포스트맨에서 구독 가능)
app.get('/api/events/stream', (req, res) => sse.init(req, res))

// 3) 설치된 인스턴스(installedAppId) 확인용 헬퍼
app.get('/api/installed', (req, res) => {
  try {
    const files = fs.existsSync(CONTEXT_DIR) ? fs.readdirSync(CONTEXT_DIR) : []
    const contexts = files
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const c = JSON.parse(fs.readFileSync(path.join(CONTEXT_DIR, f), 'utf8'))
        return {
          installedAppId: c.installedAppId,
          locationId: c.locationId,
          // 선택된 기기 id 리스트(간단히 확인용)
          monitoredDeviceIds: (c.config?.monitored || []).map(it => it.deviceConfig?.deviceId)
        }
      })
    res.json(contexts)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// 4) 기기 목록
app.get('/api/devices', async (req, res) => {
  const { installedAppId, locationId } = req.query
  if (!installedAppId) return res.status(400).json({ error: 'installedAppId is required' })
  try {
    const ctx = await smartapp.withContext(installedAppId)
    const params = {}
    if (locationId) params.locationId = locationId // 특정 Location으로 필터링 가능
    const devices = await ctx.api.devices.list(params)
    res.json(devices)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// 5) 기기 전체 상태 스냅샷
app.get('/api/devices/:deviceId/status', async (req, res) => {
  const { installedAppId } = req.query
  const { deviceId } = req.params
  if (!installedAppId) return res.status(400).json({ error: 'installedAppId is required' })
  try {
    const ctx = await smartapp.withContext(installedAppId)
    const status = await ctx.api.devices.getStatus(deviceId)
    res.json(status)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// 6) 사용자 Location 목록
app.get('/api/locations', async (req, res) => {
  const { installedAppId } = req.query
  if (!installedAppId) return res.status(400).json({ error: 'installedAppId is required' })
  try {
    const ctx = await smartapp.withContext(installedAppId)
    const locs = await ctx.api.locations.list()
    res.json(locs)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}${CALLBACK_PATH}`)
})
