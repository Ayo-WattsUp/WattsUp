// routes/dailyAggregation.js
const express = require('express');
const router = express.Router();

const { aggregateAndSaveDailyData } = require('../services/dailyAggregationService');
const DailyOperation = require('../models/mongodb/dailyOperation');
const DailyPowerDelta = require('../models/mongodb/dailyPowerDelta');

// 수동 일일 데이터 집계 실행 (기간 지정 가능)
router.post("/aggregate", async (req, res) => {
    try {
        // 요청 본문에서 days 값을 가져오고, 없으면 기본값 1을 사용합니다.
        const { days } = req.query;
        const d = days || 1;
        console.log(`🔄 [DailyAggregationAPI] 수동 일일 데이터 집계 요청. 기간: ${d}일`);

        const results = [];
        // 지정된 일수(d)만큼 반복하여 집계 함수를 호출합니다.
        for (let i = 1; i <= d; i++) {
            console.log(`[API] ${i}일 전 데이터 집계 시작...`);
            // aggregateAndSaveDailyData 함수에 'i'를 넘겨주어 대상 날짜를 지정합니다.
            const result = await aggregateAndSaveDailyData(i);
            results.push(result);
            console.log(`[API] ${i}일 전 데이터 집계 완료.`);
        }

        res.json({
            success: true,
            message: `${d}일간의 데이터 집계를 성공적으로 완료했습니다.`,
            data: results
        });

    } catch (error) {
        console.error("❌ [DailyAggregationAPI] 수동 일일 데이터 집계 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 저장된 가동여부 데이터 조회
router.get("/operations", async (req, res) => {
    try {
        const { days = 7 } = req.query;
        console.log(`📊 [DailyAggregationAPI] 가동여부 데이터 조회 요청 (${days}일)`);
        
        const operations = await DailyOperation.find()
            .sort({ timestamp: -1 })
            .limit(parseInt(days));
        
        res.json({
            success: true,
            count: operations.length,
            data: operations
        });
        
    } catch (error) {
        console.error("❌ [DailyAggregationAPI] 가동여부 데이터 조회 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 저장된 전력변화량 데이터 조회
router.get("/power-deltas", async (req, res) => {
    try {
        const { days = 7 } = req.query;
        console.log(`📊 [DailyAggregationAPI] 전력변화량 데이터 조회 요청 (${days}일)`);
        
        const powerDeltas = await DailyPowerDelta.find()
            .sort({ timestamp: -1 })
            .limit(parseInt(days));
        
        res.json({
            success: true,
            count: powerDeltas.length,
            data: powerDeltas
        });
        
    } catch (error) {
        console.error("❌ [DailyAggregationAPI] 전력변화량 데이터 조회 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 특정 날짜의 데이터 조회
router.get("/operations/:date", async (req, res) => {
    try {
        const { date } = req.params; // YYYY-MM-DD 형식
        console.log(`📅 [DailyAggregationAPI] ${date} 가동여부 데이터 조회`);
        
        const targetDate = new Date(date + 'T00:00:00.000Z');
        const operation = await DailyOperation.findOne({ timestamp: targetDate });
        
        if (!operation) {
            return res.status(404).json({
                success: false,
                error: "해당 날짜의 데이터를 찾을 수 없습니다."
            });
        }
        
        res.json({
            success: true,
            data: operation
        });
        
    } catch (error) {
        console.error("❌ [DailyAggregationAPI] 특정 날짜 가동여부 데이터 조회 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 특정 날짜의 전력변화량 데이터 조회
router.get("/power-deltas/:date", async (req, res) => {
    try {
        const { date } = req.params; // URL 파라미터에서 날짜 추출
        const { houseId } = req.query; // 쿼리 파라미터에서 houseId 추출
        
        console.log(`📅 [DailyAggregationAPI] ${date} 전력변화량 데이터 조회${houseId ? ` (houseId: ${houseId})` : ''}`);
        
        const targetDate = new Date(date + 'T00:00:00.000Z');
        
        // 조건에 따른 쿼리 구성
        let query = { timestamp: targetDate };
        if (houseId) {
            query['houses.houseId'] = houseId;
        }
        
        const powerDelta = await DailyPowerDelta.findOne(query);
        
        if (!powerDelta) {
            return res.status(404).json({
                success: false,
                error: "해당 날짜의 데이터를 찾을 수 없습니다."
            });
        }
        
        res.json({
            success: true,
            data: powerDelta
        });
        
    } catch (error) {
        console.error("❌ [DailyAggregationAPI] 특정 날짜 전력변화량 데이터 조회 실패:", error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;