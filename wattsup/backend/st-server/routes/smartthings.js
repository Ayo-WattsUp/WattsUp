// routes/smartthings.js
const express = require("express");
const crypto = require('crypto');
const axios = require('axios');
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");

const { User, Household, HouseholdMember, StConnection } = require('../config/database');
const DbContextStore = require('../storage/db-context-store');

const router = express.Router();

const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;
const scope = 'r:locations:* r:devices:*';

// const contextStore = new DbContextStore(StConnection);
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
    const body = req.body;
    // SmartThings는 이제 confirmationUrl을 confirmationData 객체 안에 보냅니다.
    if (body && body.lifecycle === 'CONFIRMATION' && body.confirmationData && body.confirmationData.confirmationUrl) {
        try {
            console.log("Confirmation request received, sending GET to: ", body.confirmationData.confirmationUrl)
            await axios.get(body.confirmationData.confirmationUrl);
            res.status(200).json({statusCode: 200, message: "Confirmation successful"});
        } catch (e) {
            console.error('Confirmation GET failed:', e.message);
            res.status(500).json({ error: 'Confirmation failed' });
        }
        return;
    }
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
    // 실제 서비스에서는 이 라우터를 호출하기 전에
    // 반드시 사용자가 서비스에 로그인하여 세션에 user_id가 있어야 함
    // 여기서는 테스트를 위해 임의의 user_id를 쿼리로 받곘음
    const { userId } = req.query;
    if (!userId) {
        return res.status(400).send('A logged-in userId is required. (e.g., /smart/login?userId=1)');
    }
    req.session.user_id = userId; // 세션에 사용자 ID 저장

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
        const userId = req.session.user_id; // 로그인 시 세션에 저장된 사용자 ID

        console.log("ctx: ", ctx);
        console.log("ctx: ", ctx.locationId);
                

        const sse = new SSE();
        userSSEStreams.set(ctx.locationId, sse);

        await ctx.api.subscriptions.delete();
        await ctx.api.subscriptions.subscribeToCapability("switch", "*", "switchHandler");

        console.log("OAuth successful. authToken and installedAppId generated.");
        
        const redirectUrl = `https://j13a201a.p.ssafy.io/smart/oauth/redirect?authToken=${ctx.authToken}&installedAppId=${ctx.installedAppId}`;
        res.redirect(redirectUrl);

    } catch (error) {
        console.error("OAuth Callback Error:", error);
        next(error);
    }
});

// SSE Event Stream Endpoint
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