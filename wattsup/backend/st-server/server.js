require("dotenv").config();
const express = require("express");
const logger = require("morgan");
const bodyParser = require("body-parser");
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

const rawBodyParser = bodyParser.raw({ type: '*/*' });

server.post("/smartthings/callback", rawBodyParser, (req, res) => {
    console.log("--- INCOMING SMARTTHINGS REQUEST ---");
    console.log("HEADERS:", JSON.stringify(req.headers, null, 2));
    console.log("RAW BODY:", req.body.toString());
    smartApp.handleHttpCallback(req, res);
});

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
    // 
    // .confirmation() 핸들러를 제거했습니다. 이 로직은 handleHttpCallback에 의해 자동으로 처리됩니다.
    //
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