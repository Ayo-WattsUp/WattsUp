// routes/smartthings.js
const express = require("express");
const crypto = require('crypto');
const axios = require('axios');
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");
const short = require('short-uuid'); // 그룹코드 난수 생성용

// 데이터베이스 모델 가져오기
const { User, Device } = require('../models'); 
const DeviceEvent = require('../models/deviceEvent'); 

const router = express.Router();

const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;
const scope = 'r:locations:* r:devices:* x:devices:*';
const weatherApiKey = process.env.WEATHER_API_KEY;

const contextStore = new FileContextStore("data");
const userSSEStreams = new Map();

// --- 날씨 API 호출 함수 ---
async function getSeoulWeather() {
    try {
        const url = `https://api.openweathermap.org/data/2.5/weather?q=Seoul&appid=${weatherApiKey}&units=metric`;
        const response = await axios.get(url);
        const data = response.data;
        return {
            temperature: data.main.temp,
            condition: data.weather[0].main,
        };
    } catch (error) {
        console.error("날씨 정보 조회 실패:", error.message);
        return null; // 실패 시 null 반환
    }
}

const smartApp = new SmartApp()
    .appId(appId)
    .clientId(clientId)
    .clientSecret(clientSecret)
    .contextStore(contextStore)
    .redirectUri(redirectUri)
    .subscribedEventHandler("switchHandler", async (ctx, event) => {
        console.log("스위치 변경 수신:", JSON.stringify(event, null, 2));


        try {
            // 1. 이벤트가 발생한 기기의 전체 최신 상태를 조회합니다.
            // (이벤트 페이로드에는 스위치 정보만 담겨있어 전력량 등을 알 수 없기 때문)
            const deviceStatus = await ctx.api.devices.getStatus(event.deviceId);
            const mainComponent = deviceStatus.components.main;

            // 2. 날씨 정보와 가구 인원 수 조회 (가구 인원은 DB에서 가져와야 함)
            const weatherInfo = await getSeoulWeather();
            const user = await User.findOne({ where: { locationId: event.locationId } });
            // ToDo: User 모델에 householdMembers 컬럼을 추가하고 사용자에게 입력받는 로직 필요
            const householdMembers = user ? 4 /* user.householdMembers */ : null; // 임시값 4

            // 3. MongoDB에 저장할 데이터 객체 생성
            const eventData = {
                stDeviceId: event.deviceId,
                locationId: event.locationId,
                
                power: mainComponent.switch.switch.value,
                machineState: mainComponent.washerOperatingState.machineState.value,
                jobState: mainComponent.washerOperatingState.washerJobState.value,
                
                powerConsumption: {
                    power: mainComponent.powerConsumptionReport.powerConsumption.value.power,
                    energy: mainComponent.powerConsumptionReport.powerConsumption.value.energy,
                    deltaEnergy: mainComponent.powerConsumptionReport.powerConsumption.value.deltaEnergy,
                },
                
                weatherInfo: weatherInfo,
                householdMembers: householdMembers,
            };

            // 4. MongoDB에 저장
            const newEvent = new DeviceEvent(eventData);
            await newEvent.save();
            console.log(`이벤트 (stDeviceId: ${event.deviceId})가 MongoDB에 저장되었습니다.`);

            // 5. SSE로 클라이언트에 이벤트 전송
            const sse = userSSEStreams.get(event.locationId);
            if (sse) {
                sse.send(eventData); // 가공된 전체 데이터를 클라이언트에 전송
                console.log(`SSE로 이벤트 전송됨: ${event.deviceId}`);
            }

        } catch (error) {
            console.error("이벤트 처리 중 오류 발생:", error.message);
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
        return res.status(400).send({ errorMessage: "installedAppId가 필요합니다." });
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
            errorMessage: devices.length > 0 ? "" : "해당 위치에 스위치 기기를 찾을 수 없습니다.",
            devices: devices.sort((a, b) => a.label.localeCompare(b.label)),
        });
    } catch (error) {
        // 리프레시 토큰이 만료되면 이 오류가 발생합니다.
        console.error("기기 정보 조회 중 오류:", error.message);
        res.status(401).send({ // 401 Unauthorized 사용
            errorMessage: `세션이 만료되었거나 유효하지 않습니다. 다시 로그인해주세요. 오류: ${error.message}`,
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
        // 1. OAuth 콜백 처리 및 컨텍스트 가져오기
        const ctx = await smartApp.handleOAuthCallback(req);
        const { locationId, installedAppId, authToken, refreshToken } = ctx;
        
        console.log("OAuth 인증 성공. 사용자 데이터 처리 중...");

        // 2. DB에서 사용자(location) 존재 여부 확인
        let user = await User.findOne({ where: { locationId } });

        if (user) {
            // -- 기존 사용자 --
            console.log(`기존 사용자를 찾았습니다 (locationId: ${locationId}). 토큰을 업데이트합니다.`);
            user.authToken = authToken;
            user.refreshToken = refreshToken;
            await user.save();
        } else {
            // -- 신규 사용자 --
            console.log(`신규 사용자입니다. locationId: ${locationId}에 대한 레코드를 생성합니다.`);
            const connectionCode = short.generate().substring(0, 6).toUpperCase();
            
            user = await User.create({
                locationId: locationId,
                stAccessToken: authToken,
                stRefreshToken: refreshToken,
                connectionCode: connectionCode,
            });

            // 신규 사용자의 기기 정보를 가져와 저장
            console.log("신규 사용자의 기기를 가져와 저장합니다...");
            const deviceList = await ctx.api.devices.list();
            const devicePromises = deviceList.map(d => {
                return Device.create({
                    user_id: user.userId, // 관계 설정
                    stDeviceId: d.deviceId, // st_device_id
                    deviceName: d.label, // device_name
                    manufacturer: d.manufacturerName, // manufacturer
                });
            });
            await Promise.all(devicePromises);
            console.log(`${devicePromises.length}개의 기기가 저장되었습니다.`);
        }

        // 3. SSE 연결 설정
        const sse = new SSE();
        userSSEStreams.set(locationId, sse);

        // 4. 구독을 재설정하여 최신 상태 유지
        await ctx.api.subscriptions.delete();
        await ctx.api.subscriptions.subscribeToCapability("switch", "*", "switchHandler");
        console.log("기기 구독이 설정되었습니다.");

        // 5. 리디렉션
        const redirectUrl = `${serverUrl}/oauth/redirect?authToken=${authToken}&installedAppId=${installedAppId}`;
        res.redirect(redirectUrl);

    } catch (error) {
        console.error("OAuth 콜백 오류:", error);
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