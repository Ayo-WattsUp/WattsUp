package com.ssafy.wattsup.recommendation.mongo;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;

/**
 * Mongo predictions 컬렉션 조회
 * - 내 기기 예측: { device_id: String(deviceId), horizon_days: <n> } 최신 1건
 * - 제품 예측: { productId: Long(productId), horizon_days: <n> } 최신 1건
 * 반환 DTO는 문서 원형을 보존
 */
@Repository
@RequiredArgsConstructor
public class PredictionMongoRepository {

    private final MongoTemplate mongoTemplate;

    private static final String COLL = "predictions";

    public Optional<PredictionDoc> findLatestDeviceForecast(Long deviceId, int horizonDays) {
        Query q = new Query()
                .addCriteria(Criteria.where("device_id").is(String.valueOf(deviceId)))
                .addCriteria(Criteria.where("horizon_days").is(horizonDays))
                .with(Sort.by(Sort.Direction.DESC, "generated_at"))
                .limit(1);

        Document doc = mongoTemplate.findOne(q, Document.class, COLL);
        return Optional.ofNullable(map(doc));
    }

    public Optional<PredictionDoc> findLatestProductForecast(Long productId, int horizonDays) {
        Query q = new Query()
                .addCriteria(Criteria.where("productId").is(productId))
                .addCriteria(Criteria.where("horizon_days").is(horizonDays))
                .with(Sort.by(Sort.Direction.DESC, "generated_at"))
                .limit(1);

        Document doc = mongoTemplate.findOne(q, Document.class, COLL);
        return Optional.ofNullable(map(doc));
    }

    private PredictionDoc map(Document d) {
        if (d == null)
            return null;

        PredictionDoc.PredModel model = null;
        Object m = d.get("model");
        if (m instanceof Document md) {
            model = new PredictionDoc.PredModel(
                    md.getString("name"),
                    md.getString("version"),
                    toInt(md.get("prediction_length")),
                    toInt(md.get("internal_chunk")));
        }

        @SuppressWarnings("unchecked")
        Map<String, Double> days = (Map<String, Double>) d.get("days");

        return new PredictionDoc(
                d.getString("device_id"),
                getLong(d.get("productId")),
                d.getString("userId"),
                d.getString("name"),
                toInstant(d.get("generated_at")),
                model,
                toInt(d.get("horizon_days")),
                d.getString("start_date"),
                d.getString("end_date"),
                days);
    }

    private Instant toInstant(Object v) {
        if (v instanceof java.util.Date dt)
            return dt.toInstant();
        if (v instanceof org.bson.BsonDateTime bd)
            return Instant.ofEpochMilli(bd.getValue());
        return null;
    }

    private Integer toInt(Object v) {
        if (v instanceof Integer i)
            return i;
        if (v instanceof Number n)
            return n.intValue();
        if (v instanceof String s) {
            try {
                return Integer.parseInt(s);
            } catch (NumberFormatException ignore) {
            }
        }
        return null;
    }

    private Long getLong(Object v) {
        if (v instanceof Long l)
            return l;
        if (v instanceof Number n)
            return n.longValue();
        if (v instanceof String s) {
            try {
                return Long.parseLong(s);
            } catch (NumberFormatException ignore) {
            }
        }
        return null;
    }

    /** Mongo 문서 DTO */
    public static record PredictionDoc(
            String device_id,
            Long productId,
            String userId,
            String name,
            Instant generated_at,
            PredModel model,
            Integer horizon_days,
            String start_date,
            String end_date,
            Map<String, Double> days) {
        public static record PredModel(String name, String version, Integer prediction_length, Integer internal_chunk) {
        }
    }
}
