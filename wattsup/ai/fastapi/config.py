"""
AI 서버 설정 파일
수정!!!
"""
import os
from typing import Optional
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    """애플리케이션 설정"""
    
    # 서버 설정
    app_name: str = "WattsUp AI Server"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000
    
    # 데이터베이스 설정
    database_url: str = "postgresql://user:password@localhost:5432/wattsup"
    redis_url: str = "redis://localhost:6379"
    
    # 모델 설정
    model_path: str = "./models/"
    model_name: str = "power_prediction_model.pkl"
    
    # MCP 서버 설정
    mcp_server_name: str = "wattsup-ai-server"
    mcp_server_version: str = "1.0.0"
    
    # API 키 설정
    api_key: Optional[str] = None
    
    class Config:
        env_file = ".env"
        case_sensitive = False

# 전역 설정 인스턴스
settings = Settings()
