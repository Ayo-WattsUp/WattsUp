require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const cookieSession = require('cookie-session');
const logger = require('morgan');
const encodeUrl = require('encodeurl');
const SSE = require('express-sse');
const FileContextStore = require('@smartthings/file-context-store');
const SmartApp = require('@smartthings/smartapp');

const PORT = process.env.PORT || 8083;
const APP_ID = process.env.APP_ID;
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const SERVER_URL = process.env.SERVER_URL; // e.g., https://j13a201a.p.ssafy.io/st/smartthings
const API_URL = process.env.API_URL || 'https://api.smartthings.com';
const REDIRECT_URI = `${SERVER_URL}/oauth/callback`;
const SCOPE = encodeUrl('r:locations:* r:devices:* x:devices:*');

const contextStore = new FileContextStore('data'); // 설치 컨텍스트(액세스 토큰 등) 파일 저장
const sseByLocation = new Map();

const smartApp = new SmartApp()
  .appId(APP_ID)
  .clientId(CLIENT_ID)
  .clientSecret(CLIENT_SECRET)
  .contextStore(contextStore)
  .redirectUri(REDIRECT_URI)
  // 설치 완료 시 디바이스 구독 설정
  .installed(async (ctx, installData) => {
    await subscribeAll(ctx);
  })
  // 설정 변경 시 재구독
  .updated(async (ctx, updateData) => {
    await ctx.api.subscriptions.delete();
    await subscribeAll(ctx);
  })
  // ---- 이벤트 핸들러들 ----
  .subscribedEventHandler('powerHandler', async (ctx, evt) => pushEvent(ctx, evt))
  .subscribedEventHandler('energyHandler', async (ctx, evt) => pushEvent(ctx, evt))
  .subscribedEventHandler('switchHandler', async (ctx, evt) => pushEvent(ctx, evt))
  .subscribedEventHandler('temperatureHandler', async (ctx, evt) => pushEvent(ctx, evt))
  .subscribedEventHandler('humidityHandler', async (ctx, evt) => pushEvent(ctx, evt));

// 공통 구독 설정: 전력/에너지/스위치/온습도(가전 전력 분석 중심)
async function subscribeAll(ctx) {
  // 전체 위치에 대해 "*"(모든 디바이스) 구독 — 필요 시 카테고리/캡빌리티 조건으로 필터 가능
  const subs = [
    ['powerMeter', '*', 'powerHandler'],
    ['energyMeter', '*', 'energyHandler'],
    ['switch', 'switch', 'switchHandler'],
    ['temperatureMeasurement', '*', 'temperatureHandler'],
    ['relativeHumidityMeasurement', '*', 'humidityHandler'],
  ];
  for (const [cap, attr, handler] of subs) {
    await ctx.api.subscriptions.subscribeToCapability(cap, attr, handler);
  }
}

// SSE로 이벤트 푸시
function pushEvent(ctx, evt) {
  const sse = sseByLocation.get(ctx.locationId);
  if (!sse) return;
  const payload = {
    ts: new Date().toISOString(),
    locationId: ctx.locationId,
    deviceId: evt.deviceId,
    componentId: evt.componentId,
    capability: evt.capability,
    attribute: evt.attribute,
    value: evt.value,
    unit: evt.unit,
  };
  try { sse.send(payload); } catch (e) { console.error(e.message); }
}

/* ------------------ WEB SERVER ------------------ */
const app = express();
app.use(cors());
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  cookieSession({
    name: 'session',
    keys: ['key1', 'key2'],
  })
);

// SmartThings Webhook 콜백 (lifecycle: PING/CONFIRMATION/INSTALL/UPDATE/EVENT 등)
app.post('/smartthings/callback', (req, res) => {
  // SmartApp SDK가 서명 검증/라이프사이클 분기 처리
  smartApp.handleHttpCallback(req, res);
});

// OAuth 시작: SmartThings 권한 요청
app.get('/oauth/login', (req, res) => {
  const url =
    `${API_URL}/oauth/authorize?` +
    `client_id=${encodeURIComponent(CLIENT_ID)}` +
    `&scope=${SCOPE}` +
    `&response_type=code` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
  res.redirect(url);
});

// OAuth 콜백: 액세스/리프레시 토큰 저장 및 구독 세팅
app.get('/oauth/callback', async (req, res, next) => {
  try {
    const ctx = await smartApp.handleOAuthCallback(req);
    const location = await ctx.api.locations.get(ctx.locationId);
    req.session.smartThings = {
      locationId: ctx.locationId,
      locationName: location?.name,
      installedAppId: ctx.installedAppId,
    };
    // 사용자별 SSE 스트림 준비
    sseByLocation.set(ctx.locationId, new SSE());
    await ctx.api.subscriptions.delete();
    await subscribeAll(ctx);
    // 프론트 없이 확인용: 설치 ID 반환
    res.status(200).json({
      message: 'OAuth complete',
      locationId: ctx.locationId,
      installedAppId: ctx.installedAppId,
    });
  } catch (e) {
    next(e);
  }
});

// 디바이스 전체 + 상태 (전력/에너지 포함)
app.get('/devices', async (req, res, next) => {
  try {
    const installedAppId = req.headers['installedappid'] || req.query.installedAppId;
    const ctx = await smartApp.withContext(installedAppId);
    const list = await ctx.api.devices.list();

    // 냉장고/에어컨/세탁기/건조기/TV 위주 필터 (필요시 조정)
    const targetCategories = new Set(['Refrigerator', 'AirConditioner', 'Washer', 'Dryer', 'TV']);
    const devices = await Promise.all(
      list
        .filter(d => d.components?.[0]?.categories?.[0]?.name && targetCategories.has(d.components[0].categories[0].name))
        .map(async (d) => {
          const status = await ctx.api.devices.getStatus(d.deviceId);
          const main = status?.components?.main || {};
          return {
            deviceId: d.deviceId,
            label: d.label,
            category: d.components?.[0]?.categories?.[0]?.name,
            power: main.powerMeter?.power?.value ?? null,
            energy: main.energyMeter?.energy?.value ?? null,
            switch: main.switch?.switch?.value ?? null,
            temperature: main.temperatureMeasurement?.temperature?.value ?? null,
            humidity: main.relativeHumidityMeasurement?.humidity?.value ?? null,
            raw: main, // 디버그/확장용
          };
        })
    );

    res.json({ installedAppId, locationId: ctx.locationId, devices });
  } catch (e) {
    next(e);
  }
});

// 위치/사용자 컨텍스트 조회(설치 컨텍스트 기준)
app.get('/locations', async (req, res, next) => {
  try {
    const installedAppId = req.headers['installedappid'] || req.query.installedAppId;
    const ctx = await smartApp.withContext(installedAppId);
    const locations = await ctx.api.locations.list();
    res.json({ installedAppId, locations });
  } catch (e) {
    next(e);
  }
});

// 간단 사용자 컨텍스트(설치 컨텍스트 보유 정보)
app.get('/me', async (req, res, next) => {
  try {
    const installedAppId = req.headers['installedappid'] || req.query.installedAppId;
    const ctx = await smartApp.withContext(installedAppId);
    res.json({
      installedAppId,
      locationId: ctx.locationId,
      // SmartThings는 개인정보 API를 직접 제공하지 않으므로 설치/위치 기반 컨텍스트 제공
    });
  } catch (e) {
    next(e);
  }
});

// SSE 스트림(실시간 이벤트)
app.get('/events/stream', async (req, res, next) => {
  try {
    const installedAppId = req.headers['installedappid'] || req.query.installedAppId;
    const ctx = await smartApp.withContext(installedAppId);
    let sse = sseByLocation.get(ctx.locationId);
    if (!sse) {
      sse = new SSE();
      sseByLocation.set(ctx.locationId, sse);
    }
    sse.init(req, res);
  } catch (e) {
    next(e);
  }
});

// 헬스체크
app.get('/health', (req, res) => res.status(200).json({ ok: true, ts: new Date().toISOString() }));

// 에러 처리
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err?.stack || err);
  res.status(500).json({ error: err?.message || 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`[st-server] listening on :${PORT}`);
  console.log(`[st-server] webhook callback: /smartthings/callback`);
});
