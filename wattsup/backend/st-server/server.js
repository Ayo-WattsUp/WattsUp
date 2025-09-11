require("dotenv").config();
const express = require("express");
const logger = "morgan";
const SmartApp = require("@smartthings/smartapp");
const FileContextStore = require("@smartthings/file-context-store");
const SSE = require("express-sse");

const port = process.env.PORT || 8083;
const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;

// 컨텍스트 저장을 위해 'data' 폴더 사용
const contextStore = new FileContextStore("data");

// 사용자별 실시간 이벤트 스트림 관리를 위한 Map
const userSSEStreams = new Map();

/*
 * SmartApp 설정
 */
const smartApp = new SmartApp()
  .appId(appId)
  .clientId(clientId)
  .clientSecret(clientSecret)
  .contextStore(contextStore)
  .redirectUri(redirectUri)
  .enableEventLogging(2) // 이벤트 로깅 활성화 (개발 시 유용)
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
  // 다른 기기 상태(on/off)도 실시간으로 받기 위한 핸들러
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

/*
 * Express 서버 설정
 */
const server = express();
server.use(express.json());
// server.use(logger("dev")); // 필요 시 로그 활성화

// SmartThings 플랫폼からの Webhook POST 요청 처리
// SmartThings 개발자 워크스페이스에 설정한 Target URL과 일치해야 함
server.post("/smartthings/callback", (req, res) => {
  smartApp.handleHttpCallback(req, res);
});

// 설치된 앱의 기기 목록과 상태를 반환하는 API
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

// SmartThings OAuth 인증 콜백 처리
server.get("/oauth/callback", async (req, res, next) => {
  try {
    const ctx = await smartApp.handleOAuthCallback(req);

    // 사용자(Location)별 SSE 스트림 생성 및 등록
    const sse = new SSE();
    userSSEStreams.set(ctx.locationId, sse);

    // 기존 구독 모두 삭제 후 새로 등록
    await ctx.api.subscriptions.delete();
    await ctx.api.subscriptions.subscribeToCapability("powerMeter", "*", "powerMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("energyMeter", "*", "energyMeterHandler");
    await ctx.api.subscriptions.subscribeToCapability("switch", "switch", "switchHandler");

    console.log(`OAuth successful for location ${ctx.locationId}, installedAppId ${ctx.installedAppId}`);
    
    // 인증 성공 후 리디렉션 (필요시 프론트엔드 페이지로 수정)
    // const frontendUrl = `https://your-frontend-domain.com/callback?authToken=${ctx.authToken}&installedAppId=${ctx.installedAppId}`;
    // res.redirect(frontendUrl);
    res.send("<h1>인증 성공!</h1><p>이 창을 닫고 앱으로 돌아가세요.</p>");

  } catch (error) {
    next(error);
  }
});

// 실시간 이벤트 수신을 위한 SSE 엔드포인트
server.get("/events", async (req, res) => {
  const installedAppId = req.headers.installedappid;
  if (!installedAppId) {
    return res.status(400).send({ error: "installedappid header is required" });
  }

  try {
    // 컨텍스트에서 locationId를 가져와 올바른 SSE 스트림에 연결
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