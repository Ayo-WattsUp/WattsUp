# app/core/config.py
from __future__ import annotations
from pathlib import Path
from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, SecretStr

# (경로 상수는 그대로 두셔도 됩니다)
#BASE_FASTAPI_DIR = Path(__file__).resolve().parents[2]  # .../backend/ai-server
#BASE_AI_DIR      = Path(__file__).resolve().parents[3]  # .../backend
#BASE_REPO_DIR    = Path(__file__).resolve().parents[4]  # .../S13P21A201/wattsup

class Settings(BaseSettings):
    # 공용 디렉토리
    model_dir: str | None = None
    artifacts_dir: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore",  # 👈 알 수 없는 env는 무시(선택)
    )

    # 서버
    app_name: str | None = Field(None, env="APP_NAME")
    debug: bool = Field(False, env="DEBUG")
    host: str | None = Field(None, env="HOST")
    port: int | None = Field(None, env="PORT")

    # 데이터베이스/캐시
    database_url: str | None = Field(None, env="DATABASE_URL")
    redis_url: str | None = Field(None, env="REDIS_URL")

    # 모델
    model_path: str | None = Field(None, env="MODEL_PATH")
    model_name: str | None = Field(None, env="MODEL_NAME")

    # MCP
    mcp_server_name: str | None = Field(None, env="MCP_SERVER_NAME")
    mcp_server_version: str | None = Field(None, env="MCP_SERVER_VERSION")

    # 비즈니스 서버
    business_server_url: str | None = Field(None, env="BUSINESS_SERVER_URL")
    business_api_timeout: int | None = Field(None, env="BUSINESS_SERVER_TIMEOUT")
    # business_server_api_key: Optional[SecretStr] = Field(None, env="BUSINESS_SERVER_API_KEY")

    st_server_url: str | None = Field(None, env="ST_SERVER_URL")
    
    # 공용 API 키
    mcp_api_key: Optional[SecretStr] = Field(None, env="MCP_API_KEY")
    mcp_model: str | None = Field(None, env="MCP_MODEL")
    mcp_api_base: str | None = Field(None, env="MCP_API_BASE")
    mcp_http_server_url: str | None = Field(None, env="MCP_HTTP_SERVER_URL")
    # 로깅
    log_level: str | None = Field("INFO", env="LOG_LEVEL")

    # MongoDB
    mongo_uri: str | None = Field(None, env="MONGO_URI")
    mongo_db_name: str | None = Field(None, env="MONGO_DB_NAME")
    # 👇 새 필드 추가 (에러 원인 1 해결)
    mongodb_forecast_coll: str = Field("device_forecasts", env="MONGODB_FORECAST_COLL")
    mongo_db_username: str | None = Field(None, env="MONGO_DB_USERNAME")
    mongo_db_password: str | None = Field(None, env="MONGO_DB_PW")

    # 인제스천 스케줄
    ingestion_run_hour: int | None = Field(2, env="INGESTION_RUN_HOUR")
    ingestion_run_minute: int | None = Field(0, env="INGESTION_RUN_MINUTE")
    # 👇 올바른 철자 필드 추가 (에러 원인 2 해결)
    ingestion_tz: str = Field("UTC", env="INGESTION_TZ")

settings = Settings()
