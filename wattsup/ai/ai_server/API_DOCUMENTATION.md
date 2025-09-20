# 사용자 메타데이터 API 문서

## 개요
비즈니스 서버에서 모든 사용자의 메타데이터와 날씨 데이터를 한 번에 가져와서 캐싱하는 API입니다. 서버 최초 실행 시 1회 호출되고, 매일 0시에 자동으로 업데이트됩니다.

## API 엔드포인트

### 1. 사용자 메타데이터 조회 (비즈니스 서버에서 가져오기)
**GET** `/user-metadata/{house_id}`

비즈니스 서버에서 사용자 메타데이터를 가져와서 캐싱합니다. 먼저 캐시에서 조회하고, 없으면 비즈니스 서버에서 가져옵니다.

#### 경로 매개변수
- `house_id`: 사용자 집 ID (예: "house_001")

#### 응답
```json
{
  "status": "success",
  "message": "사용자 메타데이터 조회 성공 (비즈니스 서버)",
  "data": {
    "houseId": "house_001",
    "houseType": "TWO_THREE",
    "appliances": [
      {
        "name": "TV",
        "power_consumption": 150.0,
        "energy_efficiency": 0.85,
        "active_inactive": [
          "2023-10-05 00:00:00.000",
          "2023-10-05 23:59:59.967"
        ]
      }
    ],
    "temperature": 25.5,
    "windchill": 23.0,
    "humidity": 60.0,
    "updated_at": "2024-01-15T10:30:00"
  },
  "cached": false,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 2. 캐시에서만 사용자 메타데이터 조회
**GET** `/user-metadata/cache/{house_id}`

외부 API 호출 없이 캐시에서만 사용자 메타데이터를 조회합니다.

#### 응답
```json
{
  "status": "success",
  "message": "사용자 메타데이터 조회 성공",
  "data": {
    "houseId": "house_001",
    "houseType": "TWO_THREE",
    "appliances": [...],
    "temperature": 25.5,
    "windchill": 23.0,
    "humidity": 60.0,
    "updated_at": "2024-01-15T10:30:00"
  },
  "cached": true,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 3. 비즈니스 서버 헬스 체크
**GET** `/user-metadata/external/health`

비즈니스 서버의 상태를 확인합니다.

#### 응답
```json
{
  "status": "success",
  "message": "비즈니스 서버 헬스 체크 완료",
  "external_api_healthy": true,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 4. 모든 사용자 메타데이터 조회 (비즈니스 서버)
**GET** `/user-metadata/external/all`

비즈니스 서버에서 모든 사용자의 메타데이터와 날씨 데이터를 한 번에 가져와서 캐시에 저장합니다.

#### 응답
```json
{
  "status": "success",
  "message": "비즈니스 서버에서 5명의 사용자 메타데이터 조회 및 캐싱 완료",
  "total_users": 5,
  "cached_users": 5,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 5. 사용자 메타데이터 삭제
**DELETE** `/user-metadata/{house_id}`

특정 사용자의 메타데이터를 캐시에서 삭제합니다.

#### 응답
```json
{
  "status": "success",
  "message": "사용자 메타데이터가 삭제되었습니다: house_001",
  "timestamp": "2024-01-15T10:30:00"
}
```

### 6. 캐시 통계 조회
**GET** `/user-metadata/cache/stats`

현재 캐시된 사용자 수와 상태를 조회합니다.

#### 응답
```json
{
  "status": "success",
  "message": "캐시 통계 조회 성공",
  "stats": {
    "cache_type": "redis",
    "total_cached_users": 5,
    "cache_keys": ["user_metadata:house_001", "user_metadata:house_002"]
  },
  "timestamp": "2024-01-15T10:30:00"
}
```

### 7. 만료된 캐시 정리
**POST** `/user-metadata/cache/cleanup`

만료된 캐시를 수동으로 정리합니다.

#### 응답
```json
{
  "status": "success",
  "message": "만료된 캐시 3개가 정리되었습니다",
  "cleared_count": 3,
  "timestamp": "2024-01-15T10:30:00"
}
```

### 8. 스케줄러 상태 조회
**GET** `/user-metadata/scheduler/status`

사용자 메타데이터 스케줄러의 상태를 조회합니다.

#### 응답
```json
{
  "status": "success",
  "message": "스케줄러 상태 조회 성공",
  "scheduler_status": {
    "is_running": true,
    "update_interval_hours": 24,
    "next_update_time": "2024-01-16T00:00:00"
  },
  "timestamp": "2024-01-15T10:30:00"
}
```

### 9. 강제 업데이트
**POST** `/user-metadata/scheduler/force-update`

모든 사용자 메타데이터를 즉시 업데이트합니다.

#### 응답
```json
{
  "status": "success",
  "message": "사용자 메타데이터 강제 업데이트 완료",
  "timestamp": "2024-01-15T10:30:00"
}
```

## 데이터 모델

### houseType 값
- `"ONE"`: 1인가구 (숫자: 0)
- `"TWO_THREE"`: 2~3인가구 (숫자: 1)
- `"FOUR_PLUS"`: 4인 이상 가구 (숫자: 2)

### 가전기기 정보 (ApplianceInfo)
- `name`: 가전기기 이름 (예: "TV", "에어컨")
- `power_consumption`: 전력 소비량 (W)
- `energy_efficiency`: 에너지 효율 (0.0 ~ 1.0)
- `active_inactive`: 활성/비활성 시간 범위 배열 (예: ["2023-10-05 00:00:00.000", "2023-10-05 23:59:59.967"])

## 캐싱 정책
- 비즈니스 서버에서 모든 사용자 데이터를 한 번에 받아서 캐시합니다
- 데이터는 하루 동안 캐시됩니다
- 매일 0시에 자동으로 업데이트됩니다
- Redis를 사용하여 캐싱 (Redis가 없으면 메모리 캐시 사용)
- 만료된 캐시는 자동으로 정리됩니다

## 에러 처리
- 400: 잘못된 요청 (유효하지 않은 houseType, 필수 필드 누락 등)
- 404: 사용자 메타데이터를 찾을 수 없음
- 500: 서버 내부 오류

## 사용 예시

### 1. 사용자 메타데이터 조회 (비즈니스 서버에서 가져오기)
```bash
curl -X GET "http://localhost:8000/user-metadata/house_001"
```

### 2. 캐시에서만 사용자 메타데이터 조회
```bash
curl -X GET "http://localhost:8000/user-metadata/cache/house_001"
```

### 3. 비즈니스 서버 헬스 체크
```bash
curl -X GET "http://localhost:8000/user-metadata/external/health"
```

### 4. 모든 사용자 메타데이터 조회 (비즈니스 서버)
```bash
curl -X GET "http://localhost:8000/user-metadata/external/all"
```

### 5. 캐시 통계 조회
```bash
curl -X GET "http://localhost:8000/user-metadata/cache/stats"
```

### 6. 강제 업데이트
```bash
curl -X POST "http://localhost:8000/user-metadata/scheduler/force-update"
```
