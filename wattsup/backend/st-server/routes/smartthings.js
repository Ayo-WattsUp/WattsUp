// routes/smartthings.js
const express = require("express");
const crypto = require('crypto');
const SSE = require("express-sse");
const FileContextStore = require("@smartthings/file-context-store");
const SmartApp = require("@smartthings/smartapp");
const short = require('short-uuid'); // 그룹코드 난수 생성용

// 데이터베이스 모델 가져오기
const { User, Device } = require('../models/mysql'); 
const DeviceEvent = require('../models/mongodb/deviceEvent');

const router = express.Router();

const appId = process.env.APP_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const serverUrl = process.env.SERVER_URL;
const redirectUri = `${serverUrl}/oauth/callback`;
const scope = 'r:locations:* r:devices:* x:devices:*';

const contextStore = new FileContextStore("data");
const userSSEStreams = new Map();


const smartApp = new SmartApp()
    .appId(appId)
    .clientId(clientId)
    .clientSecret(clientSecret)
    .contextStore(contextStore)
    .redirectUri(redirectUri)
    .subscribedEventHandler("switchHandler", async (ctx, event) => {
        console.log("✅ [SwitchEventHandler] 'switchHandler'가 성공적으로 호출되었습니다.");
        console.log("✅ [SwitchEventHandler] 수신된 이벤트 상세 정보:", JSON.stringify(event, null, 2));

        try {
            // 1. SmartThings deviceId로 MySQL에서 해당 device 정보 찾기
            const stDeviceId = event.deviceId;
            console.log(`🔍 [SwitchEventHandler] SmartThings 기기 ID로 데이터베이스 검색 중: ${stDeviceId}`);
            
            const device = await Device.findOne({ 
                where: { stDeviceId: stDeviceId } 
            });

            if (!device) {
                console.error(`❌ [SwitchEventHandler] 기기를 찾을 수 없습니다. ST Device ID: ${stDeviceId}`);
                return;
            }

            console.log(`✅ [SwitchEventHandler] 기기 발견! MySQL Device ID: ${device.deviceId}, 기기명: ${device.deviceName}`);

            // 2. 이벤트 데이터 가공
            const eventData = {
                eventId: event.eventId,
                locationId: event.locationId,
                stDeviceId: event.deviceId,
                capability: event.capability,
                attribute: event.attribute,
                value: event.value,
                valueType: event.valueType,
                unit: event.unit || '',
                stateChange: event.stateChange
            };

            console.log(`📝 [SwitchEventHandler] 가공된 이벤트 데이터:`, JSON.stringify(eventData, null, 2));

            // 3. MongoDB에 저장
            const deviceEvent = new DeviceEvent({
                deviceId: device.deviceId, // MySQL의 device_id 참조
                timestamp: new Date(event.eventTime || new Date().toISOString()),
                eventType: 'switch',
                eventData: eventData
            });

            await deviceEvent.save();
            console.log(`💾 [SwitchEventHandler] MongoDB 저장 완료! Event ID: ${deviceEvent._id}`);

            // 4. SSE로 클라이언트에 이벤트 전송
            const sse = userSSEStreams.get(event.locationId);
            if (sse) {
                const sseData = {
                    type: 'switch',
                    deviceName: device.deviceName,
                    value: event.value,
                    timestamp: deviceEvent.timestamp,
                    eventData: eventData
                };
                sse.send(sseData);
                console.log(`📡 [SwitchEventHandler] SSE 전송 성공! (locationId: ${event.locationId})`);
            } else {
                console.warn(`⚠️ [SwitchEventHandler] SSE 스트림을 찾을 수 없습니다 (locationId: ${event.locationId}). 클라이언트가 연결되지 않았을 수 있습니다.`);
            }

        } catch (error) {
            console.error("❌ [SwitchEventHandler] 이벤트 처리 중 심각한 오류 발생:", error);
            console.error("❌ [SwitchEventHandler] 오류 상세:", error.stack);
        }
    })
    .subscribedEventHandler("powerConsumptionReportHandler", async (ctx, event) => {
        console.log("✅ [PowerConsumptionReportEventHandler] 'powerConsumptionReportHandler'가 성공적으로 호출되었습니다.");
        console.log("✅ [PowerConsumptionReportEventHandler] 수신된 이벤트 상세 정보:", JSON.stringify(event, null, 2));
        
        try {
            // 1. SmartThings deviceId로 MySQL에서 해당 device 정보 찾기
            const stDeviceId = event.deviceId;
            console.log(`🔍 [PowerConsumptionReportEventHandler] SmartThings 기기 ID로 데이터베이스 검색 중: ${stDeviceId}`);
            
            const device = await Device.findOne({ 
                where: { stDeviceId: stDeviceId } 
            });

            if (!device) {
                console.error(`❌ [PowerConsumptionReportEventHandler] 기기를 찾을 수 없습니다. ST Device ID: ${stDeviceId}`);
                return;
            }

            console.log(`✅ [PowerConsumptionReportEventHandler] 기기 발견! MySQL Device ID: ${device.deviceId}, 기기명: ${device.deviceName}`);

            // 2. 전력 소비 데이터 가공
            const powerValue = event.value;
            console.log(`⚡ [PowerConsumptionReportEventHandler] 전력 데이터 파싱:`, {
                energy: powerValue.energy,
                deltaEnergy: powerValue.deltaEnergy,
                power: powerValue.power,
                timeRange: `${powerValue.start} ~ ${powerValue.end}`
            });

            const eventData = {
                eventId: event.eventId,
                locationId: event.locationId,
                stDeviceId: event.deviceId,
                capability: event.capability,
                attribute: event.attribute,
                powerData: {
                    energy: powerValue.energy,
                    deltaEnergy: powerValue.deltaEnergy,
                    power: powerValue.power,
                    powerEnergy: powerValue.powerEnergy,
                    persistedEnergy: powerValue.persistedEnergy,
                    energySaved: powerValue.energySaved,
                    start: powerValue.start,
                    end: powerValue.end
                },
                valueType: event.valueType,
                unit: event.unit || '',
                stateChange: event.stateChange
            };

            console.log(`📝 [PowerConsumptionReportEventHandler] 가공된 이벤트 데이터:`, JSON.stringify(eventData, null, 2));

            // 3. MongoDB에 저장
            const deviceEvent = new DeviceEvent({
                deviceId: device.deviceId, // MySQL의 device_id 참조
                timestamp: new Date(event.eventTime || new Date().toISOString()),
                eventType: 'powerConsumptionReport',
                eventData: eventData
            });

            await deviceEvent.save();
            console.log(`💾 [PowerConsumptionReportEventHandler] MongoDB 저장 완료! Event ID: ${deviceEvent._id}`);

            // 4. SSE로 클라이언트에 이벤트 전송
            const sse = userSSEStreams.get(event.locationId);
            if (sse) {
                const sseData = {
                    type: 'powerConsumptionReport',
                    deviceName: device.deviceName,
                    powerData: eventData.powerData,
                    timestamp: deviceEvent.timestamp,
                    eventData: eventData
                };
                sse.send(sseData);
                console.log(`📡 [PowerConsumptionReportEventHandler] SSE 전송 성공! (locationId: ${event.locationId})`);
            } else {
                console.warn(`⚠️ [PowerConsumptionReportEventHandler] SSE 스트림을 찾을 수 없습니다 (locationId: ${event.locationId}). 클라이언트가 연결되지 않았을 수 있습니다.`);
            }

        } catch (error) {
            console.error("❌ [PowerConsumptionReportEventHandler] 이벤트 처리 중 심각한 오류 발생:", error);
            console.error("❌ [PowerConsumptionReportEventHandler] 오류 상세:", error.stack);
        }
    });

// SmartThings Lifecycle Events
router.post("/", async (req, res) => {
    // [DEBUG] 모든 POST 요청을 로그로 남겨서 SmartThingsからの通信自体を確認
    console.log("📬 [Webhook] /smart 경로로 POST 요청을 받았습니다.");
    console.log("📬 [Webhook] 요청 Body:", JSON.stringify(req.body, null, 2));

    // SmartThings는 PING 요청을 보내 서버가 살아있는지 확인합니다. 
    // EVENT 요청이 아니면 핸들러가 실행되지 않으므로, 어떤 종류의 요청인지 확인하는 것이 중요합니다.
    if (req.body.lifecycle === 'PING') {
        console.log("❤️ [Webhook] SmartThings로부터 PING 요청을 수신했습니다. 서버가 정상 동작 중입니다.");
    }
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

let globalFrontendUrl;

// Login Endpoint - 프론트엔드 URL을 받아서 세션에 저장
router.get('/signup', (req, res) => {
    const state = crypto.randomBytes(16).toString('hex');
    
    // 프론트엔드에서 전달한 URL 받기 (쿼리 파라미터로)
    const frontendUrl = req.query.frontendUrl || process.env.FRONTEND_URL || 'https://j13a201a.p.ssafy.io';
    
    // 세션에 프론트엔드 URL과 state 저장
    req.session.oauth_state = state;
    req.session.frontend_url = frontendUrl;
    globalFrontendUrl = frontendUrl;
    
    console.log(`🚀 [OAuth] 프론트엔드 URL 저장: ${frontendUrl}`);

    const authorizationUrl = new URL('https://api.smartthings.com/oauth/authorize');
    authorizationUrl.searchParams.append('client_id', clientId);
    authorizationUrl.searchParams.append('response_type', 'code');
    authorizationUrl.searchParams.append('scope', scope);
    authorizationUrl.searchParams.append('redirect_uri', redirectUri);
    authorizationUrl.searchParams.append('state', state);

    console.log(`Redirecting to: ${authorizationUrl.toString()}`);
    res.redirect(authorizationUrl.toString());
});

// OAuth Callback Endpoint - 세션에서 프론트엔드 URL 가져오기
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
            user.stAccessToken = authToken;
            user.stRefreshToken = refreshToken;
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
                householdMembers: 1,
            });

            // 신규 사용자의 기기 정보를 가져와 저장
            console.log("신규 사용자의 기기를 가져와 저장합니다...");
            const deviceList = await ctx.api.devices.list();
            const devicePromises = deviceList.map(d => {
                // OCF modelNumber에서 연식 정보 추출
                let releaseYear = null;
                try {
                    if (d.ocf && d.ocf.modelNumber) {
                        const modelParts = d.ocf.modelNumber.split('|');
                        if (modelParts.length >= 2 && modelParts[1].length >= 4) {
                            const yearString = modelParts[1].substring(0, 4);
                            const year = parseInt(yearString);
                            if (year >= 1990 && year <= 2030) {
                                releaseYear = year;
                                console.log(`📅 [OAuth] ${d.label} 연식 정보: ${releaseYear}년 (modelNumber: ${d.ocf.modelNumber})`);
                            }
                        }
                    }
                } catch (parseError) {
                    console.warn(`⚠️ [OAuth] ${d.label} 연식 파싱 실패:`, parseError.message);
                }

                return Device.create({
                    user_id: user.userId,
                    stDeviceId: d.deviceId,
                    deviceName: d.label,
                    manufacturer: d.manufacturerName,
                    category: d.components[0].categories[0].name,
                    releaseYear: releaseYear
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
        await ctx.api.subscriptions.subscribeToCapability("powerConsumptionReport", "*", "powerConsumptionReportHandler");

        console.log("기기 구독이 설정되었습니다.");

        // 5. 세션에서 프론트엔드 URL 가져오기
        const frontendUrl = globalFrontendUrl || 'https://j13a201a.p.ssafy.io';
        console.log(`🌐 [OAuth] 프론트엔드 URL: ${frontendUrl}`);

        // 6. 쿠키 설정 (프론트엔드 URL에 따른 동적 설정)
        const isLocalhost = frontendUrl.includes('localhost');
        
        const cookieOptions = {
            httpOnly: false, // JavaScript에서 접근 가능하도록 설정
            secure: !isLocalhost, // localhost가 아닐 때만 HTTPS 요구
            sameSite: 'lax', // CSRF 공격 방지
            maxAge: 24 * 60 * 60 * 1000, // 24시간
        };

        // 배포 환경에서만 domain 설정
        if (!isLocalhost) {
            cookieOptions.domain = '.p.ssafy.io'; // 서브도메인에서도 접근 가능
        }

        const refreshTokenOptions = {
            ...cookieOptions,
            httpOnly: true, // refreshToken은 JavaScript 접근 불가
            maxAge: 30 * 24 * 60 * 60 * 1000, // 30일
        };

        // ⚠️ 로컬 프론트엔드 + 배포 서버 조합의 경우 쿠키 설정 불가능
        if (isLocalhost) {
            console.warn(`⚠️ [OAuth] 로컬 프론트엔드 감지. 쿠키 대신 URL 파라미터로 토큰 전달합니다.`);
            
            // URL 파라미터로 토큰 전달 (보안상 권장하지 않지만 개발 환경에서만 사용)
            const params = new URLSearchParams({
                auth: 'success',
                setup: 'complete',
                accessToken: authToken,
                locationId: locationId,
                installedAppId: installedAppId
            });
            
            res.redirect(`${frontendUrl}/?${params.toString()}`);
        } else {
            // 일반적인 쿠키 설정
            res.cookie('accessToken', authToken, cookieOptions);
            res.cookie('locationId', locationId, cookieOptions);
            res.cookie('refreshToken', refreshToken, refreshTokenOptions);
            res.cookie('installedAppId', installedAppId, cookieOptions);
            res.cookie('connectionCode', connectionCode, cookieOptions);

            console.log(`🍪 토큰 정보를 쿠키에 저장했습니다. 프론트엔드로 리다이렉트합니다.`);
            res.redirect(`${frontendUrl}/?auth=success&setup=complete`);
        }

    } catch (error) {
        console.error("OAuth 콜백 오류:", error);
        
        // 에러 발생 시 프론트엔드로 에러 정보와 함께 리다이렉트
        const frontendUrl = req.session.frontend_url || process.env.FRONTEND_URL || 'https://j13a201a.p.ssafy.io';
        const errorMessage = encodeURIComponent(error.message || '인증 처리 중 오류가 발생했습니다.');
        res.redirect(`${frontendUrl}/?auth=error&message=${errorMessage}`);
    }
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