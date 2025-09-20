# ===== base =====
FROM python:3.12-slim

# System deps (인증서/타임존, 빌드시 편의 패키지 약간)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates tzdata build-essential \
 && rm -rf /var/lib/apt/lists/*

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONPATH=/app

# 모델 경로(런타임에 volume 마운트 권장)
ENV MODEL_PATH=/models \
    MODEL_NAME=trained_tft_model_0917.pth

WORKDIR /app

# 의존성 먼저 복사(있다면)
COPY requirements.txt* /app/
# 의존성 설치: requirements.txt 있으면 우선 사용, 없으면 최소 셋업
RUN pip install --upgrade pip && \
    if [ -f "requirements.txt" ]; then \
        pip install -r requirements.txt; \
    else \
        pip install fastapi uvicorn[standard] pydantic pydantic-settings \
                   aiohttp numpy pymongo redis python-dotenv; \
    fi && \
    # CPU용 PyTorch (GPU 쓰면 아래 줄 삭제하고 CUDA용 인덱스로 설치)
    pip install --index-url https://download.pytorch.org/whl/cpu torch

# 앱 코드 복사
COPY . /app

# 모델 디렉토리 준비(호스트 모델 마운트 권장: -v $(pwd)/models:/models)
RUN mkdir -p /models

# 서비스 포트
EXPOSE 8000

# uvicorn 실행 (환경변수 PORT로 오버라이드 가능)
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
