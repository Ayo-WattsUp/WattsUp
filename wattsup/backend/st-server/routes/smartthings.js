// routes/smartthings.js
const express = require("express");
const crypto = require('crypto');
const axios = require('axios');
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");

const router = express.Router();

const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;
const scope = 'r:locations:* r:devices:* x:devices:*';

const contextStore = new FileContextStore("data");
const userSSEStreams = new Map();
let globalSSE;


const smartApp = new SmartApp()
    .appId(appId)
    .clientId(clientId)
    .clientSecret(clientSecret)
    .contextStore(contextStore)
    .redirectUri(redirectUri)
    .subscribedEventHandler("switchHandler", async (ctx, event) => {
        console.log("switch change received");
        if (event.componentId === "main") {
            const locationId = ctx.locationId;
            const sse = userSSEStreams.get(locationId);
            globalSSE = sse;
            if (sse && event.locationId === ctx.locationId) {
                try {
                    sse.send({
                        event: event,
                        deviceId: event.deviceId,
                        switchState: event.value,
                    });
                     console.log(`EVENT SENT to SSE: ${event.deviceId} ${event.attribute}: ${event.value}`);
                } catch (e) {
                    console.log(e.message);
                }
            }
        }
    });

// SmartThings Lifecycle Events
router.post("/", async (req, res) => {
    req.url = req.originalUrl;
    console.log("url: ", url);
    smartApp.handleHttpCallback(req, res);
});

// Device List Endpoint
router.get("/", async (req, res) => {
    const installedAppId = req.headers.installedappid || req.query.installedAppId;
    if (!installedAppId) {
        return res.status(400).send({ errorMessage: "installedAppId is required" });
    }

    try {
        const ctx = await smartApp.withContext(installedAppId);
        const deviceList = await ctx.api.devices.list();
        const ops = deviceList
            .filter((it) => it.components[0].categories[0].name !== "Charger")
            .map(async (it) => {
                const state = await ctx.api.devices.getStatus(it.deviceId);
                let status = 'OFFLINE';
                if (state.components && state.components.main && state.components.main.switch) {
                    status = state.components.main.switch.switch.value;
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
            installedAppId: installedAppId,
            locationId: ctx.api.config.locationId,
            errorMessage: devices.length > 0 ? "" : "No switch devices found in location",
            devices: devices.sort((a, b) => a.label.localeCompare(b.label)),
        });
    } catch (error) {
        res.status(500).send({
            errorMessage: `${error.message || error}`,
            devices: [],
        });
    }
});

// Login Endpoint
router.get('/login', (req, res) => {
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

// OAuth Callback Endpoint
router.get("/oauth/callback", async (req, res, next) => {
    try {
        const ctx = await smartApp.handleOAuthCallback(req);

        console.log("accessToken: ", ctx.authToken);
        console.log("refreshToken: ", ctx.refreshToken);
        console.log("installedAppId: ", ctx.installedAppId);
        console.log("locationId: ", ctx.locationId);

        // SSE 연결을 설정
        const sse = new SSE();
        userSSEStreams.set(ctx.locationId, sse);

        await ctx.api.subscriptions.delete();
        await ctx.api.subscriptions.subscribeToCapability("switch", "*", "switchHandler");

        console.log("OAuth successful. authToken and installedAppId generated.");
        
        const redirectUrl = `${serverUrl}/oauth/redirect?authToken=${ctx.authToken}&installedAppId=${ctx.installedAppId}`;
        res.redirect(redirectUrl);

    } catch (error) {
        console.error("OAuth Callback Error:", error);
        next(error);
    }
});

/*
oaut redirect 임시 확인용
*/
router.get("/oauth/redirect", (req, res) => {
    // 쿼리 매개변수에서 인증 토큰과 설치된 앱 ID를 가져옵니다.
    const { authToken, refreshToken, installedAppId } = req.query;

    console.log("authToken: ", authToken);
    console.log("refreshToken: ", refreshToken);
    console.log("installedAppId: ", installedAppId);

    // 간단한 HTML 응답을 보냅니다.
    const htmlResponse = `
        <!DOCTYPE html>
        <html lang="ko">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>인증 성공</title>
            <style>
                body { font-family: sans-serif; text-align: center; padding-top: 50px; }
                .container { max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }
                h1 { color: #4CAF50; }
                pre { background: #f4f4f4; padding: 10px; border-radius: 4px; overflow-x: auto; text-align: left; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>인증이 완료되었습니다!</h1>
                <p>이제 SmartThings와의 연동이 완료되었으며, 백엔드 서버에서 데이터를 수신할 수 있습니다.</p>
                <p>앱을 닫고 백엔드 콘솔 로그를 확인하세요.</p>
                
                <h2>전달된 정보</h2>
                <pre>
authToken: ${authToken}
installedAppId: ${installedAppId}
                </pre>
            </div>
        </body>
        </html>
    `;
    
    res.send(htmlResponse);
});


// SSE Event Stream Endpoint
//클라이언트가 서버로부터 실시간 알림이나 데이터를 받아볼 수 있는 "구독 채널" 역할
router.get("/events", (req, res) => {
    const { locationId } = req.query;
    if (!locationId) {
        return res.status(400).send('locationId query parameter is required.');
    }
    const userSSE = userSSEStreams.get(locationId);

    if (userSSE) {
        console.log(`SSE connection established for location: ${locationId}`);
        userSSE.init(req, res);
    } else {
        res.status(404).send('No active event stream for the given location.');
    }
});

module.exports = router;