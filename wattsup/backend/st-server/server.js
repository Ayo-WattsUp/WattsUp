require("dotenv").config();
const express = require("express");
const logger = require("morgan");
const bodyParser = require("body-parser"); // body-parser 불러오기
const SmartApp = require("@smartthings/smartapp");
const FileContextStore = require("@smartthings/file-context-store");
const SSE = require("express-sse");

const port = process.env.PORT || 8083;
const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;

const contextStore = new FileContextStore("data");
const userSSEStreams = new Map();

const server = express();
// server.use(logger("dev"));

// =================================================================
// 🚨 중요: SmartThings 콜백 핸들러를 위한 설정
// =================================================================
// 원본 요청(raw body)을 Buffer 형태로 받기 위한 미들웨어.
// 서명 검증을 위해 반드시 JSON 파서보다 먼저, 그리고 이 라우터에만 적용해야 합니다.
const rawBodyParser = bodyParser.raw({ type: '*/*' });

server.post("/smartthings/callback", rawBodyParser, (req, res) => {
    // --- 디버깅 로그 추가 ---
    console.log("--- INCOMING SMARTTHINGS REQUEST ---");
    console.log("HEADERS:", JSON.stringify(req.headers, null, 2));
    // Buffer로 받은 req.body를 문자열로 변환하여 로그 출력
    console.log("RAW BODY:", req.body.toString());

    // 이제 SmartApp 핸들러가 안전하게 요청을 처리합니다.
    smartApp.handleHttpCallback(req, res);
});

// 이제 다른 API들을 위해 JSON 파서를 전역으로 사용합니다.
server.use(express.json());


/*
 * SmartApp 설정
 */
const smartApp = new SmartApp()
    .appId(appId)
    .clientId(clientId)
    .clientSecret(clientSecret)
    .contextStore(contextStore)
    .redirectUri(redirectUri)
    .enableEventLogging(2) // 이벤트 로깅 활성화
    // --- 디버깅 로그 추가: CONFIRMATION 핸들러 ---
    // PING이 성공하면, 앱 등록 시 CONFIRMATION 요청이 들어옵니다.
    .confirmation(async (ctx, confirmationData) => {
        console.log(`CONFIRMATION received:`, confirmationData);
    })
    .subscribedEventHandler("powerMeterHandler", (ctx, event) => {
        // ... (이하 핸들러 동일)
    })
    .subscribedEventHandler("energyMeterHandler", (ctx, event) => {
        // ... (이하 핸들러 동일)
    })
    .subscribedEventHandler("switchHandler", (ctx, event) => {
        // ... (이하 핸들러 동일)
    });

// ... (이하 GET /devices, GET /oauth/callback, GET /events 라우터 및 server.listen은 이전과 동일)
// 기기 목록과 상태를 반환하는 API
server.get("/devices", async (req, res) => {
  const installedAppId = req.headers.installedappid;
  if (!installedAppId) {
    return res.status(400).send({ error: "installedappid header is required" });
  }

  try {
    const ctx = await smartApp.withContext(installedAppId);
    const deviceList = await ctx.api.devices.list();

    const ops = deviceList.map(async (device) => {
      const status = await ctx.api.devices.getStatus(device.deviceId);
      return {
        deviceId: device.deviceId,
        label: device.label,
        components: device.components,
        status: status.components.main,
      };
    });

    const devices = await Promise.all(ops);

    res.send({
      installedAppId,
      locationId: ctx.api.config.locationId,
      devices,
    });
  } catch (error) {
    res.status(500).send({ error: error.message || "An error occurred" });
  }
});

// OAuth 인증 콜백
server.get("/oauth/callback", async (req, res, next) => {
  try {
    const ctx = await smartApp.handleOAuthCallback(req);
    const sse = new SSE();
    userSSEStreams.set(ctx.locationId, sse);

    await ctx.api.subscriptions.delete();
    await ctx.api.subscriptions.subscribeToCapability("powerMeter", "*", "powerMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("energyMeter", "*", "energyMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("switch", "switch", "switchHandler");

    console.log(`OAuth successful for location ${ctx.locationId}, installedAppId ${ctx.installedAppId}`);
    res.send("<h1>인증 성공!</h1><p>이 창을 닫고 앱으로 돌아가세요.</p>");
  } catch (error) {
    next(error);
  }
});

// SSE 엔드포인트
server.get("/events", async (req, res) => {
  const installedAppId = req.headers.installedappid;
  if (!installedAppId) {
    return res.status(400).send({ error: "installedappid header is required" });
  }

  try {
    const ctx = await smartApp.withContext(installedAppId);
    const userSSE = userSSEStreams.get(ctx.locationId);

    if (userSSE) {
      console.log(`SSE connection established for location ${ctx.locationId}`);
      userSSE.init(req, res);
    } else {
      res.status(404).send({ error: "No active event stream for this installed app." });
    }
  } catch (error) {
     res.status(500).send({ error: error.message || "An error occurred" });
  }
});


server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});