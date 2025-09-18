package com.ssafy.wattsup.report.repository;

import java.time.Instant;

import org.springframework.stereotype.Repository;

@Repository
public class EnergyMongoRepository {

    // TODO: @Autowired MongoTemplate mongoTemplate;

    public EnergyAggregationResult aggregateDay(Long userId, Long deviceId, Instant startUtc, Instant endUtc,
            int thresholdW) {
        // TODO: MongoDB Aggregation 파이프라인 작성
        // mongoTemplate.aggregate(...) 결과를 매핑
        return new EnergyAggregationResult(0.0, 0L, 0.0, false);
    }
}
