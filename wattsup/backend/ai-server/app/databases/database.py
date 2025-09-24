# app/databases/database.py
"""
데이터베이스 연결 및 세션 관리 (옵셔널)
- DATABASE_URL / REDIS_URL 이 없으면 비활성화하고 서버는 정상 동작
- 필요 시 .env에 값 추가 + 드라이버 설치 후 재기동하면 바로 사용 가능
"""
from __future__ import annotations
import logging
from typing import Generator, Optional

from app.core.config import settings

logger = logging.getLogger(__name__)

# ------------------------------------------------------------------------------
# Optional: SQLAlchemy (필요할 때만 초기화)
# ------------------------------------------------------------------------------
engine = None
SessionLocal = None

if settings.database_url:
    print("mysql url인식 완료")
    try:
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        print("MySQL 연결 시작")
        # 드라이버(예: psycopg2)가 없거나 URL이 잘못되면 여기서 예외가 납니다.
        engine = create_engine(
            settings.database_url,
            pool_pre_ping=True,
            future=True,
        )
        print("engine 연결 완료")
        SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)
        print("sessionmaker 연결 완료")
        logger.info("SQLAlchemy engine initialized.")
    except Exception as e:
        logger.warning(f"SQL disabled (failed to init engine): {e}")
        engine = None
        SessionLocal = None
else:
    logger.info("SQL disabled (no DATABASE_URL).")


def get_db() -> Generator:
    """
    FastAPI 의존성용 DB 세션 제공.
    - SQL이 비활성화면 RuntimeError 발생 (이 의존성을 실제로 쓰지 않는 경우엔 호출 자체가 안 됨)
    """
    if not SessionLocal:
        raise RuntimeError("SQL is disabled (no DATABASE_URL or failed to init engine).")
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ------------------------------------------------------------------------------
# Optional: Redis (필요할 때만 초기화)
# ------------------------------------------------------------------------------
redis_client = None
if settings.redis_url:
    print("redis url인식 완료")
    try:
        import redis as _redis
        print("redis 연결 시작")
        redis_client = _redis.from_url(settings.redis_url, decode_responses=True)
        # 연결 확인
        redis_client.ping()
        print("redis 연결 완료")
        logger.info("Redis connected.")
    except Exception as e:
        logger.warning(f"Redis disabled (connection failed): {e}")
        redis_client = None
else:
    logger.info("Redis disabled (no REDIS_URL).")


def get_redis():
    """Redis 클라이언트 반환 (없으면 None)"""
    return redis_client


# ------------------------------------------------------------------------------
# Database Manager
#  - 지금은 AI서버에서 SQL 조회를 안 쓰므로, 엔진 없으면 예외를 던지게 함.
#  - 나중에 필요해지면 실제 테이블/ORM 로직으로 교체.
# ------------------------------------------------------------------------------
class DatabaseManager:
    """데이터베이스 관리 클래스"""

    def __init__(self):
        self.engine = engine
        self.redis = redis_client

    def _ensure_sql(self):
        if not self.engine:
            raise RuntimeError("SQL is disabled (no engine).")

    def execute_query(self, query: str, params: dict | None = None) -> list:
        """원시 SQL 실행 (엔진 필요)"""
        self._ensure_sql()
        from sqlalchemy import text  # 지연 임포트(엔진 없을 때 불필요한 의존성 방지)
        with self.engine.connect() as connection:
            result = connection.execute(text(query), params or {})
            return [dict(row._mapping) for row in result]

    # def get_user_info(self, user_id: str) -> dict | None:
    #     """사용자 정보 조회 (예시)"""
    #     query = """
    #     SELECT user_id, name, family_size, house_type, region, created_at, updated_at
    #     FROM users 
    #     WHERE user_id = :user_id
    #     """
    #     rows = self.execute_query(query, {"user_id": user_id})
    #     return rows[0] if rows else None

    

    def get_all_products(self, limit: int = 100) -> list:
        """모든 제품 정보 조회 (product.py 스키마에 맞춤)"""
        query = """
        SELECT product_id, product_name, category, brand, power_watts, 
               price, release_date, specifications
        FROM products 
        ORDER BY created_at DESC
        LIMIT :limit
        """
        return self.execute_query(query, {"limit": limit})


# 전역 인스턴스
db_manager = DatabaseManager()
