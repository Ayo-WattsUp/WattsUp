package com.ssafy.wattsup.recommendation.mongo;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;

/**
 * Mongo 컬렉션 조회
 * - device_forecasts : { device_id: String(deviceId), horizon_days: <n> } 최신 1
 * - device_recommendations : { productId: Long(productId), horizon_days: <n> }
 * 최신 1
 * 반환은 문서 원형을 최대한 보존(FE 요구 필드명 유지)
 */
@Repository
@RequiredArgsConstructor
public class PredictionMongoRepository {

    private final MongoTemplate mongo;

    private static final String COLL_DEVICE = "device_forecasts";
    private static final String COLL_PRODUCT = "device_recommendations";

    public Optional<PredictionDoc> findLatestDeviceForecast(Long deviceId, int horizonDays) {
        Query q = new Query()
                .addCriteria(Criteria.where("device_id").is(String.valueOf(deviceId)))
                .addCriteria(Criteria.where("horizon_days").is(horizonDays))
                .with(Sort.by(Sort.Direction.DESC, "generated_at"))
                .limit(1);

        Document doc = mongo.findOne(q, Document.class, COLL_DEVICE);
        return Optional.ofNullable(map(doc));
    }

    public Optional<PredictionDoc> findLatestProductForecast(Long productId, int horizonDays) {
        Query q = new Query()
                .addCriteria(Criteria.where("productId").is(productId))
                .addCriteria(Criteria.where("horizon_days").is(horizonDays))
                .with(Sort.by(Sort.Direction.DESC, "generated_at"))
                .limit(1);

        Document doc = mongo.findOne(q, Document.class, COLL_PRODUCT);
        return Optional.ofNullable(map(doc));
    }

    public List<PredictionDoc> findForecastsByUserId(String userId) {
        Query q = new Query()
                .addCriteria(Criteria.where("userId").is(userId));
        q.with(Sort.by(Sort.Direction.DESC, "generated_at")).limit(1);

        Document doc = mongo.findOne(q, Document.class, COLL_DEVICE);

        if (doc == null) {
            return Collections.emptyList();
        }

        // 루트 문서에서 공통 정보 추출
        PredictionDoc.PredModel model;
        Object m = doc.get("model");
        if (m instanceof Document md) {
            model = new PredictionDoc.PredModel(
                    md.getString("name"),
                    md.getString("version"),
                    toInt(md.get("prediction_length")),
                    toInt(md.get("internal_chunk")));
        } else {
            model = null;
        }
        Integer horizonDays = toInt(doc.get("horizon_days"));
        Instant generatedAt = toInstant(doc.get("generated_at"));
        String rootUserId = doc.getString("userId");

        // 중첩된 devices 리스트 추출
        @SuppressWarnings("unchecked")
        List<Document> deviceDocs = (List<Document>) doc.get("devices");

        if (deviceDocs == null) {
            return Collections.emptyList();
        }

        // 각 device를 PredictionDoc으로 매핑
        return deviceDocs.stream()
                .map(deviceDoc -> {
                    @SuppressWarnings("unchecked")
                    Map<String, Double> days = (Map<String, Double>) deviceDoc.get("days");

                    return new PredictionDoc(
                            deviceDoc.getString("device_id"),
                            null, // productId는 device 객체에 없음
                            rootUserId,
                            deviceDoc.getString("name"),
                            generatedAt,
                            model,
                            horizonDays,
                            deviceDoc.getString("start_date"),
                            deviceDoc.getString("end_date"),
                            days);
                })
                .collect(Collectors.toList());
    }

    // -------- mapping helpers --------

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
                toLong(d.get("productId")),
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
        if (v instanceof String s)
            try {
                return Integer.parseInt(s);
            } catch (NumberFormatException ignore) {
            }
        return null;
    }

    private Long toLong(Object v) {
        if (v instanceof Long l)
            return l;
        if (v instanceof Number n)
            return n.longValue();
        if (v instanceof String s)
            try {
                return Long.parseLong(s);
            } catch (NumberFormatException ignore) {
            }
        return null;
    }

    // FE에 전달할 문서 DTO (필드명 유지)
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

        public static record PredModel(
                String name, String version, Integer prediction_length, Integer internal_chunk) {
        }
    }

    // TODO: device_forecasts 컬렉션 임시 조회
    public List<PredictionDoc> findDeviceForecasts(String deviceIdRaw, Integer horizonDays, int limit) {
        Query q = new Query()
                .addCriteria(Criteria.where("device_id").is(deviceIdRaw));
        if (horizonDays != null) {
            q.addCriteria(Criteria.where("horizon_days").is(horizonDays));
        }
        q.with(Sort.by(Sort.Direction.DESC, "generated_at"));
        if (limit > 0) {
            q.limit(limit);
        }
        List<Document> docs = mongo.find(q, Document.class, "device_forecasts");
        return docs.stream().map(this::map).filter(Objects::nonNull).toList();
    }
}
