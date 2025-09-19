# Temporal Fusion Transformer를 이용한 전력 사용량 예측

이 프로젝트는 시계열 데이터와 메타데이터를 활용하여 Temporal Fusion Transformer(TFT) 모델로 전력 사용량을 예측하는 시스템입니다.

## 🆕 다중 채널 예측 기능

**새로운 기능**: 한 가정의 모든 채널을 동시에 예측하여 향후 30일간의 전력 사용량을 예측할 수 있습니다.
- **단일 채널 예측**: 기존 방식 (한 번에 하나의 채널만 예측)
- **다중 채널 예측**: 새로운 방식 (한 가정의 모든 채널을 동시에 예측)

## 프로젝트 구조

```
monthly_model/
├── multi_channel_processor.py # 다중 채널 데이터 전처리 및 매핑
├── multi_channel_dataset.py   # 다중 채널 TFT 모델용 데이터셋 클래스
├── multi_channel_tft_model.py # 다중 채널 TFT 모델 구현
├── multi_channel_main.py      # 다중 채널 메인 실행 스크립트
├── setup_gpu_server.py       # GPU 서버 설정 확인 스크립트
├── requirements.txt          # 필요한 패키지 목록
├── README.md                # 이 파일
└── data/                    # 데이터 폴더 (GPU 서버에 업로드)
    ├── TL/                  # 메타데이터
    └── time_series_processed/ # 시계열 데이터
```

## 데이터 구조

### 입력 데이터
- **TL 폴더**: 각 가정별 가전기기에 대한 일자별 메타데이터 (JSON 형식)
- **time_series_processed 폴더**: 각 가정별 가전기기의 1시간 간격 시계열 데이터 (CSV 형식)

### 데이터 매핑
- TL 폴더의 `meta["filename"]`과 time_series_processed 폴더의 파일명을 매핑
- 1시간 단위 데이터를 1일 단위로 집계
- 슬라이딩 윈도우 방식으로 학습 데이터 생성 (step=1일)

## 주요 기능

### 1. 데이터 전처리 (`data_processor.py`)
- 메타데이터와 시계열 데이터 매핑
- 1시간 데이터를 1일 기준으로 변환
- 슬라이딩 윈도우 생성 (기본 14일 윈도우, 1일 스텝)
- 일일 통계 특성 추출 (총 소비량, 평균, 최대/최소, 표준편차, 피크 시간 등)
- 가구 유형 범주화 (1인 가구=0, 2~3인 가구=1, 4인 이상 가구=2)
- 가전기기 종류 원-핫 인코딩 (23개 카테고리)
- 가동 패턴 정보 활용 (active_inactive 라벨)
- 기상 데이터 통합 (온도, 체감온도, 습도)

### 2. 데이터셋 클래스 (`tft_dataset.py`)
- TFT 모델에 맞는 데이터셋 구성
- 훈련/검증/테스트 데이터 분할
- 데이터 정규화 및 시퀀스 생성

### 3. TFT 모델 (`tft_model.py`)
- Temporal Fusion Transformer 구현
- 변수 선택 네트워크
- 위치 인코딩
- 어텐션 메커니즘
- 정적 특성과 시계열 특성 결합

## 설치 및 실행

### 1. GPU 서버 설정
```bash
# GPU 서버 환경 확인
python setup_gpu_server.py

# 필요한 패키지 설치
pip install -r requirements.txt
```

### 2. 빠른 테스트 실행
```bash
# GPU 서버에서 실행
python multi_channel_main.py
```

### 3. 다중 채널 파이프라인 실행 (🆕)
```bash
# 전체 실행 (데이터 처리 + 모델 훈련)
python multi_channel_main.py --mode full

# 데이터 처리만
python multi_channel_main.py --mode process

# 모델 훈련만 (이미 처리된 데이터가 있는 경우)
python multi_channel_main.py --mode train
```

### 4. 고급 옵션
```bash
# 다중 채널 고급 옵션 (GPU 서버용)
python multi_channel_main.py --mode full \
    --max_houses 10 \
    --batch_size 16 \
    --epochs 100 \
    --sequence_length 14 \
    --prediction_length 7 \
    --hidden_size 128 \
    --num_heads 8 \
    --num_layers 3 \
    --learning_rate 0.0005 \
    --patience 20
```

## 주요 파라미터

- `--max_houses`: 처리할 최대 가정 수 (None이면 모든 가정)
- `--batch_size`: 배치 크기 (기본값: 16)
- `--epochs`: 훈련 에포크 수 (기본값: 50)
- `--sequence_length`: 입력 시퀀스 길이 (일 단위, 기본값: 14)
- `--prediction_length`: 예측 길이 (일 단위, 기본값: 7)
- `--hidden_size`: 히든 레이어 크기 (기본값: 64)
- `--num_heads`: 어텐션 헤드 수 (기본값: 4)
- `--num_layers`: Transformer 레이어 수 (기본값: 2)
- `--learning_rate`: 학습률 (기본값: 0.001)
- `--patience`: 조기 종료 인내심 (기본값: 15)

## 출력 파일

### 단일 채널
- `processed_data.pkl`: 전처리된 데이터
- `tft_model.pth`: 훈련된 TFT 모델

### 다중 채널 (🆕)
- `multi_channel_processed_data.pkl`: 전처리된 다중 채널 데이터
- `multi_channel_tft_model.pth`: 훈련된 다중 채널 TFT 모델

**모든 출력 파일은 `monthly_model/` 폴더에 저장됩니다.**

## 모델 특성

### 입력 특성
- **시계열 특성**: 
  - 전력 사용량: 총 소비량, 평균, 최대/최소, 표준편차, 피크 시간, 24시간 패턴
  - 기상 데이터: 온도, 체감온도, 습도 (일별 변동)
  - 가동 패턴: 가동 시간, 24시간 가동 패턴
- **정적 특성**: 
  - 가구 유형 (0, 1, 2), 기기 유형 (0=메인분전반, 1=개별가전기기), 에너지 효율성
  - 채널 번호 (24개 채널 원-핫 인코딩)
  - 가전기기 종류 (24개 카테고리 원-핫 인코딩)

### 모델 구조

#### 단일 채널 TFT
- 변수 선택 네트워크로 중요 특성 선택
- 위치 인코딩으로 시간 정보 보존
- Multi-head Attention으로 장기 의존성 학습
- 정적 특성과 시계열 특성 결합

#### 다중 채널 TFT (🆕)
- 채널 간 상호작용을 위한 어텐션 메커니즘
- 각 채널별 독립적인 인코더와 출력 레이어
- 채널 간 정보 공유를 통한 더 정확한 예측
- 30일 장기 예측 지원

## 성능 지표

모델은 다음 지표로 평가됩니다:
- **RMSE**: Root Mean Square Error
- **MAE**: Mean Absolute Error
- **MSE**: Mean Square Error

## 주의사항

1. 데이터 경로가 올바르게 설정되어 있는지 확인하세요.
2. GPU가 사용 가능한 경우 자동으로 CUDA를 사용합니다.
3. 메모리 부족 시 `batch_size`를 줄이거나 `max_houses`를 제한하세요.
4. 첫 실행 시 데이터 처리에 시간이 오래 걸릴 수 있습니다.

## 문제 해결

### 메모리 부족
- `batch_size`를 줄이세요 (예: 8, 4)
- `max_houses`로 처리할 가정 수를 제한하세요

### 데이터 파일을 찾을 수 없음
- TL 폴더와 time_series_processed 폴더 경로를 확인하세요
- 파일명 형식이 올바른지 확인하세요

### 훈련이 너무 오래 걸림
- `max_houses`로 데이터 양을 줄이세요
- `epochs`를 줄이세요
- `patience`를 줄여서 조기 종료를 빠르게 하세요
