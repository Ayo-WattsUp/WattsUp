# 전체 파이프라인 실행 가이드

## 개요
이 프로젝트는 다중 채널 전력 예측을 위한 TFT 모델의 학습, 보정치 추출, 검증을 순차적으로 실행하는 통합 파이프라인입니다.

## 파일 구조
```
monthly_model/
├── multi_channel_power_prediction_clean.ipynb    # 1단계: 모델 학습
├── household_calibration_extraction.ipynb        # 2단계: 보정치 추출
├── calibration_validation.ipynb                  # 3단계: 보정치 검증
├── integrated_pipeline_test.py                   # 통합 파이프라인 테스트
├── data_flow_validator.py                        # 데이터 흐름 검증
├── error_handler.py                              # 에러 처리 및 복구
├── run_full_pipeline.py                          # 전체 파이프라인 실행
├── models/                                       # 학습된 모델 저장
├── calibration_cache/                            # 보정치 캐시 저장
├── reports/                                      # 실행 리포트 저장
├── logs/                                         # 로그 파일 저장
└── backups/                                      # 백업 파일 저장
```

## 실행 방법

### 1. 개별 단계 실행
각 단계를 개별적으로 실행할 수 있습니다:

```bash
# 1단계: 모델 학습
jupyter nbconvert --to notebook --execute multi_channel_power_prediction_clean.ipynb

# 2단계: 보정치 추출
jupyter nbconvert --to notebook --execute household_calibration_extraction.ipynb

# 3단계: 보정치 검증
jupyter nbconvert --to notebook --execute calibration_validation.ipynb
```

### 2. 통합 파이프라인 실행
전체 파이프라인을 한 번에 실행:

```bash
# 전체 파이프라인 실행
python run_full_pipeline.py

# 또는 테스트만 실행
python integrated_pipeline_test.py
```

### 3. 데이터 흐름 검증
파일 간 데이터 전달이 정상적인지 확인:

```bash
python data_flow_validator.py
```

## 각 단계별 상세 설명

### 1단계: 모델 학습 (`multi_channel_power_prediction_clean.ipynb`)
- **목적**: TFT 모델 학습
- **입력**: 원시 전력 데이터
- **출력**: 학습된 모델 파일 (`models/trained_tft_model.pth`)
- **소요 시간**: 약 30-60분 (GPU 사용 시)

### 2단계: 보정치 추출 (`household_calibration_extraction.ipynb`)
- **목적**: 가구별/기기별 보정치 추출 및 저장
- **입력**: 학습된 모델 파일
- **출력**: 보정치 캐시 (`calibration_cache/`)
- **소요 시간**: 약 10-20분

### 3단계: 보정치 검증 (`calibration_validation.ipynb`)
- **목적**: 보정치 적용 전후 성능 비교
- **입력**: 학습된 모델 파일, 보정치 캐시
- **출력**: 검증 리포트 (`reports/`)
- **소요 시간**: 약 5-10분

## 출력 파일 설명

### 모델 파일 (`models/trained_tft_model.pth`)
- 학습된 TFT 모델의 상태 딕셔너리
- 모델 파라미터 정보
- 학습 메타데이터

### 보정치 캐시 (`calibration_cache/`)
```
calibration_cache/
├── attention_patterns/          # Attention 패턴 데이터
│   └── household_*.json
├── feature_importance/          # Feature Importance 데이터
│   └── household_*.json
├── calibration_weights/         # 보정치 가중치
│   └── household_*.json
└── appliance_patterns/          # 기기별 패턴 데이터
    └── household_*.json
```

### 검증 리포트 (`reports/`)
- 성능 개선 통계
- 가구별 보정치 효과
- 시각화 결과

## 에러 처리 및 복구

### 자동 복구 기능
- 불완전한 파일 자동 삭제
- GPU 메모리 정리
- 백업 파일 생성

### 수동 복구 방법
1. **모델 학습 실패 시**:
   - GPU 메모리 확인
   - 배치 크기 조정
   - 데이터 경로 확인

2. **보정치 추출 실패 시**:
   - 모델 파일 존재 여부 확인
   - 데이터 전처리 단계 확인
   - TFT Explainer 설정 검토

3. **보정치 검증 실패 시**:
   - 보정치 캐시 데이터 검증
   - 테스트 데이터 형식 확인
   - 성능 평가 메트릭 설정 검토

## 모니터링 및 로깅

### 로그 파일 (`logs/`)
- 실행 시간별 로그
- 에러 발생 시 상세 정보
- 복구 작업 기록

### 백업 파일 (`backups/`)
- 각 단계별 백업
- 롤백 시 사용 가능
- 타임스탬프별 관리

## 성능 최적화

### GPU 사용
- CUDA_VISIBLE_DEVICES 환경변수 설정
- 배치 크기 조정
- 메모리 사용량 모니터링

### 메모리 관리
- 불필요한 변수 삭제
- GPU 메모리 정리
- 캐시 크기 제한

## 문제 해결

### 일반적인 문제
1. **메모리 부족**: 배치 크기 감소, GPU 메모리 정리
2. **파일 경로 오류**: 상대 경로 확인, 디렉토리 생성
3. **데이터 형식 오류**: JSON 파싱 확인, 데이터 구조 검증

### 디버깅 방법
1. 로그 파일 확인
2. 중간 결과 파일 검증
3. 단계별 수동 실행

## 다음 단계

파이프라인 실행 완료 후:
1. **AI 서버 배포**: 실시간 보정값 조회 API
2. **온라인 학습**: 새로운 데이터로 보정치 업데이트
3. **운영 환경 테스트**: 실제 데이터로 성능 검증

## 문의 및 지원

문제 발생 시:
1. 로그 파일 확인
2. 에러 리포트 검토
3. 단계별 수동 실행으로 문제 격리
