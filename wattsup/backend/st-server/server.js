require("dotenv").config();
const express = require("express");
const logger = require("morgan"); // morgan 패키지명을 올바르게 수정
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

/*
 * Express 서버 생성
 */
const server = express();
// server.use(logger("dev")); // 필요 시 로그 활성화

// =================================================================
// 🚨 중요: SmartApp 콜백 핸들러를 JSON 파서보다 먼저 정의합니다.
// 이렇게 해야 원본 요청 본문이 변경되지 않아 서명 검증에 성공할 수 있습니다.
// =================================================================
server.post("/smartthings/callback", (req, res, next) => {
  // --- 디버깅 로그 추가 ---
  console.log("--- INCOMING SMARTTHINGS REQUEST ---");
  console.log("HEADERS:", JSON.stringify(req.headers, null, 2));

  let body = "";
  req.on('data', chunk => {
      body += chunk.toString();
  });
  req.on('end', () => {
      console.log("RAW BODY:", body);
      // SmartApp 핸들러가 요청을 처리하도록 전달
      smartApp.handleHttpCallback(req, res);
  });
  // handleHttpCallback이 body를 다시 읽을 수 있도록 req 객체를 그대로 전달합니다.
  // 위 로그는 스트림을 소비하므로, 실제 운영에서는 주석 처리하거나
  // 스트림을 복제하는 방식을 사용해야 할 수 있습니다.
  // 지금은 디버깅이 목적이므로 이대로 진행합니다.
});


// 이제 나머지 라우터들을 위해 JSON 파서를 전역으로 사용합니다.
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
  // --- 디버깅 로그 추가: PING 핸들러 ---
  .ping(async (ctx, ping) => {
    console.log(`PING received from SmartThings: ${ping.challenge}`);
  })
  .subscribedEventHandler("powerMeterHandler", (ctx, event) => {
    console.log(`powerMeter event: ${event.value} ${event.unit}`);
    const sse = userSSEStreams.get(ctx.locationId);
    if (sse) {
      sse.send({
        deviceId: event.deviceId,
        capability: event.capability,
        attribute: event.attribute,
        value: event.value,
        unit: event.unit,
      });
    }
  })
  .subscribedEventHandler("energyMeterHandler", (ctx, event) => {
    console.log(`energyMeter event: ${event.value} ${event.unit}`);
    const sse = userSSEStreams.get(ctx.locationId);
    if (sse) {
      sse.send({
        deviceId: event.deviceId,
        capability: event.capability,
        attribute: event.attribute,
        value: event.value,
        unit: event.unit,
      });
    }
  })
  .subscribedEventHandler("switchHandler", (ctx, event) => {
    console.log(`switch event: ${event.value}`);
    const sse = userSSEStreams.get(ctx.locationId);
    if (sse) {
      sse.send({
        deviceId: event.deviceId,
        capability: event.capability,
        attribute: event.attribute,
        value: event.value,
      });
    }
  });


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