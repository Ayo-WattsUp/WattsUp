// server.js (st-server)
// 외부는 /st 프리픽스 사용, Nginx가 /st 제거 후 이 서버로 프록시함.

require('dotenv').config()
const express = require('express')
const cors = require('cors')
const SmartApp = require('@smartthings/smartapp')
const FileContextStore = require('@smartthings/file-context-store') // default export!
const SSE = require('express-sse')
const morgan = require('morgan')
const fs = require('fs')
const path = require('path')

const PORT = process.env.PORT || 8083
const CALLBACK_PATH = process.env.CALLBACK_PATH || '/smartthings/callback'
const CONTEXT_DIR = process.env.CONTEXT_DIR || path.resolve(__dirname, '.st-context')
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'

const sse = new SSE()

// SmartApp 정의
const smartapp = new SmartApp()
  .enableEventLogging(2) // 개발 중 lifecycle payload 로깅
  .contextStore(new FileContextStore(CONTEXT_DIR)) // 설치 컨텍스트/토큰 저장

  // 설정 페이지: 모니터링할 기기 선택
  .page('mainPage', (context, page) => {
    page.section('devices', section => {
      section
        .deviceSetting('monitored')
        .capabilities([
          'switch',
          'powerMeter',
          'energyMeter',
          'temperatureMeasurement',
          'contactSensor',
          'motionSensor'
        ])
        .multiple(true)
        .permissions('r')
    })
  })

  // 설치/업데이트 시 구독 생성 (와일드카드 구독)
  .installed(async (context) => {
    await context.api.subscriptions.delete()
    if (context.config.monitored) {
      await context.api.subscriptions.subscribeToDevices(
        context.config.monitored,
        '*', '*',
        'onDeviceEvent'
      )
    }
  })
  .updated(async (context) => {
    await context.api.subscriptions.delete()
    if (context.config.monitored) {
      await context.api.subscriptions.subscribeToDevices(
        context.config.monitored,
        '*', '*',
        'onDeviceEvent'
      )
    }
  })

  // 이벤트 핸들러 → SSE로 브로드캐스트
  .subscribedEventHandler('onDeviceEvent', async (context, event) => {
    const payload = {
      installedAppId: context.installedAppId,
      locationId: context.locationId,
      deviceId: event.deviceId,
      componentId: event.componentId,
      capability: event.capability,
      attribute: event.attribute,
      value: event.value,
      stateChange: event.stateChange,
      ts: new Date().toISOString()
    }
    sse.send(payload, 'device-event')
  })

// Express 앱
const app = express()
app.use(cors({ origin: CORS_ORIGIN }))
app.use(express.json({ limit: '1mb' }))
app.use(morgan('combined'))

// 0) 헬스체크
app.get('/health', (_, res) => res.json({ ok: true, port: PORT, callback: CALLBACK_PATH }))

// 1) SmartThings Webhook 콜백 (Nginx가 /st 제거 후 이 경로로 도달)
app.post(CALLBACK_PATH, (req, res) => smartapp.handleHttpCallback(req, res))

// 2) 실시간 이벤트 SSE 스트림
app.get('/events/stream', (req, res) => sse.init(req, res))

// 3) 설치된 인스턴스 목록 확인
app.get('/installed', (req, res) => {
  try {
    const files = fs.existsSync(CONTEXT_DIR) ? fs.readdirSync(CONTEXT_DIR) : []
    const contexts = files
      .filter(f => f.endsWith('.json'))
      .map(f => {
        const c = JSON.parse(fs.readFileSync(path.join(CONTEXT_DIR, f), 'utf8'))
        return {
          installedAppId: c.installedAppId,
          locationId: c.locationId,
          monitoredDeviceIds: (c.config?.monitored || []).map(it => it.deviceConfig?.deviceId)
        }
      })
    res.json(contexts)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// 4) 기기 목록
app.get('/devices', async (req, res) => {
  const { installedAppId, locationId } = req.query
  if (!installedAppId) return res.status(400).json({ error: 'installedAppId is required' })
  try {
    const ctx = await smartapp.withContext(installedAppId)
    const params = {}
    if (locationId) params.locationId = locationId
    const devices = await ctx.api.devices.list(params)
    res.json(devices)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

// 5) 기기 상태 스냅샷
app.get('/devices/:deviceId/status', async (req, res) => {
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
app.get('/locations', async (req, res) => {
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
  console.log(`[st-server] listening on :${PORT}`)
  console.log(`[st-server] webhook callback: ${CALLBACK_PATH}`)
})
