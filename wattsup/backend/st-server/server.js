require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieSession = require("cookie-session");
const logger = require("morgan");
const crypto = require('crypto');
const axios = require('axios');
const bodyParser = require("body-parser");
const encodeUrl = require("encodeurl");
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");

const port = process.env.PORT || 8083;
const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const apiUrl = process.env.API_URL || "https://api.smartthings.com";
const redirectUri = `${serverUrl}/oauth/callback`;
// const scope = encodeUrl("r:locations:* r:devices:*"); // 제어 권한 제거
const scope = 'r:locations:* r:devices:*'; // 제어 권한 제거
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
  .subscribedEventHandler("switchHandler", async (ctx, event) => {
    console.log("switch change");
    if (event.componentId === "main") {
      const locationId = ctx.locationId;
      const sse = userSSEStreams.get(locationId);
      globalSSE = sse;
      console.log(55, globalSSE);
      if (sse && event.locationId == ctx.locationId) {
        try {
          sse.send({
            event: event,
            deviceId: event.deviceId,
            switchState: event.value,
          });
        } catch (e) {
          console.log(e.message);
        }
        console.log(
          `EVENT ${event.deviceId} ${event.componentId}.${event.capability}.${event.attribute}: ${event.value}`
        );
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
// server.use(bodyParser.raw({ type: 'application/json' }));
// server.use(bodyParser.json());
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
  console.log('OriginalUrl:', req.originalUrl);
  console.log('Body:', req.body);  // 실제 lifecycle 값 확인

  const body = req.body;
  if (body && body.lifecycle === 'CONFIRMATION' && body.confirmationUrl) {
    try {
      await axios.get(body.confirmationUrl);   // 1) SmartThings에 확인 GET
      console.log("axios get request to: ", body.confirmationUrl)
      res.status(200).json({});               // 2) SmartThings의 POST에 즉시 200 응답
    } catch (e) {
      console.error('confirmation GET failed:', e.message);
      res.status(500).json({ error: 'confirmation failed' });
    }
    return;
  }


  // req.url = req.originalUrl;
  smartApp.handleHttpCallback(req, res);
});

server.get("/smart", async (req, res) => {
  const ctx = await smartApp.withContext(req.headers.installedappid);
  try {
    const deviceList = await ctx.api.devices.list();
    const ops = deviceList
      .filter((it) => it.components[0].categories[0].name != "Charger")
      .map(async (it) => {
        const health = await ctx.api.devices.getHealth(it.deviceId);
        const state = await ctx.api.devices.getStatus(it.deviceId);
        
        // 각 장치 타입별 상태 정보 추출
        let status = health.state;
        
        // 장치 타입별 이미지 URL 설정
        if (state.components.main) {
          // 스위치 상태 확인
          if (Object.keys(state.components.main).includes("switch")) {
            status = state.components.main.switch.switch.value;
            console.log('switch status: ', status);
          }
        }
        
        return {
          deviceId: it.deviceId,
          category: it.components[0].categories[0].name,
          label: it.label,
          status: status.toUpperCase(),
        };
      });

    const devices = await Promise.all(ops);
    
    res.send({
      installedAppId: req.headers.installedAppId,
      locationId: ctx.api.config.locationId,
      errorMessage: devices.length > 0 ? "" : "No switch devices found in location",
      devices: devices.sort((a, b) => a.label.localeCompare(b.label)),
    });
  } catch (error) {
    res.send({
      errorMessage: `${error.message || error}`,
      devices: [],
    });
  }
});

/*
 * 로그인 처리 
 */
server.get('/smart/login', (req, res) => {
  // CSRF 방지를 위한 state 생성 및 세션에 저장
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauth_state = state;

  const authorizationUrl = new URL('https://api.smartthings.com/oauth/authorize');
  authorizationUrl.searchParams.append('client_id', clientId);
  authorizationUrl.searchParams.append('response_type', 'code');
  authorizationUrl.searchParams.append('scope', scope);
  authorizationUrl.searchParams.append('redirect_uri', redirectUri);
  authorizationUrl.searchParams.append('state', state);

  console.log(`Redirecting to: ${authorizationUrl.toString()}`);
  res.redirect(authorizationUrl.toString());
});

/*
 * OAuth 콜백 처리
 */
server.get("/smart/oauth/callback", async (req, res, next) => {
  try {
    const ctx = await smartApp.handleOAuthCallback(req);
    const location = await ctx.api.locations.get(ctx.locationId);

    // 세션에 컨텍스트 정보 저장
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
    
    // 기본 장치 상태 구독 (on/off 등)
    await ctx.api.subscriptions.subscribeToCapability("switch", "*", "switchHandler");
    
    console.log("authToken: ", ctx.authToken);
    console.log("installedAppId: ", ctx.installedAppId);
    const url = `https://j13a201a.p.ssafy.io/smart/oauth/redirect?authToken=${ctx.authToken}&installedAppId=${ctx.installedAppId}`;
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

// 서버 시작
server.use(bodyParser.json());
server.listen(port);
console.log(`\nPower Monitoring Server started on port ${port}`);
console.log(`Target URL: ${serverUrl}\n`);
