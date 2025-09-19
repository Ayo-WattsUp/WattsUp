from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, SecretStr

class Settings(BaseSettings):
    # pydantic-settings v2 스타일 설정
    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
    )

    # 서버
    app_name: str = Field(None, env="APP_NAME")
    debug: bool = Field(False, env="DEBUG")
    host: str = Field(None, env="HOST")
    port: int = Field(None, env="PORT")

    # 데이터베이스/캐시
    # 로컬 개발 편의를 위해 기본값 두되, 프로덕션은 환경변수로 덮어쓰는 게 안전
    database_url: str = Field(None, env="DATABASE_URL")
    redis_url: str = Field(None, env="REDIS_URL")

    # 모델
    model_path: str = Field(None, env="MODEL_PATH")
    model_name: str = Field(None, env="MODEL_NAME")

    # MCP
    mcp_server_name: str = Field(None, env="MCP_SERVER_NAME")
    mcp_server_version: str = Field(None, env="MCP_SERVER_VERSION")

    # 비즈니스 서버
    business_server_url: str = Field(None, env="BUSINESS_SERVER_URL")
    # 키/토큰은 기본값 없이 두는 것을 권장 (없으면 None)
    business_server_api_key: Optional[SecretStr] = Field(None, env="BUSINESS_SERVER_API_KEY")

    # 공용 API 키
    api_key: Optional[SecretStr] = Field(None, env="API_KEY")

    # 로깅
    log_level: str = Field(None, env="LOG_LEVEL")

    #  mongo db, ST 서버
    mongo_uri: Optional[str] = Field(None, env="MONGO_URI")
    mongo_db_name: Optional[str] = Field(None, env="MONGO_DB_NAME")
    st_daily_endpoint: Optional[str] = Field(None, env="ST_DAILY_ENDPOINT")
    ingestion_run_hour: Optional[int] = Field(None, env="INGESTION_RUN_HOUR")
    ingestion_run_minute: Optional[int] = Field(None, env="INGESTION_RUN_MINUTE")
    ingetion_tz: Optional[str] = Field(None, env="INGETION_TZ")

# 전역 설정 인스턴스
settings = Settings()
