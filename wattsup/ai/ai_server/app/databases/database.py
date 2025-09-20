"""
데이터베이스 연결 및 세션 관리
"""
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.ext.declarative import declarative_base
from typing import Generator
import redis
from config import settings

# SQLAlchemy 설정
engine = create_engine(settings.database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Redis 설정
redis_client = redis.from_url(settings.redis_url)

def get_db() -> Generator[Session, None, None]:
    """데이터베이스 세션 의존성"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_redis() -> redis.Redis:
    """Redis 클라이언트 반환"""
    return redis_client

class DatabaseManager:
    """데이터베이스 관리 클래스"""
    
    def __init__(self):
        self.engine = engine
        self.redis = redis_client
    
    def execute_query(self, query: str, params: dict = None) -> list:
        """쿼리 실행"""
        with self.engine.connect() as connection:
            result = connection.execute(text(query), params or {})
            return [dict(row._mapping) for row in result]
    
    def get_user_info(self, user_id: str) -> dict:
        """사용자 정보 조회"""
        query = """
        SELECT user_id, name, family_size, house_type, region, created_at, updated_at
        FROM users 
        WHERE user_id = :user_id
        """
        result = self.execute_query(query, {"user_id": user_id})
        return result[0] if result else None
    
    def get_product_info(self, product_id: str = None, category: str = None) -> list:
        """제품 정보 조회"""
        if product_id:
            query = """
            SELECT product_id, name, category, brand, power_consumption, 
                   energy_efficiency, price, features, created_at
            FROM products 
            WHERE product_id = :product_id
            """
            params = {"product_id": product_id}
        else:
            query = """
            SELECT product_id, name, category, brand, power_consumption, 
                   energy_efficiency, price, features, created_at
            FROM products 
            WHERE category = :category
            """
            params = {"category": category}
        
        return self.execute_query(query, params)
    
    def get_feature_importance(self, user_id: str) -> list:
        """사용자별 피쳐 중요도 조회"""
        query = """
        SELECT user_id, feature_name, importance_score, time_importance, created_at
        FROM feature_importance 
        WHERE user_id = :user_id
        ORDER BY importance_score DESC
        """
        return self.execute_query(query, {"user_id": user_id})
    
    def get_user_preferences(self, user_id: str) -> list:
        """사용자 선호도 조회"""
        query = """
        SELECT user_id, preference_type, preference_value, weight, created_at
        FROM user_preferences 
        WHERE user_id = :user_id
        """
        return self.execute_query(query, {"user_id": user_id})
    
    def save_recommendation_result(self, user_id: str, recommendations: list, processing_time: float):
        """추천 결과 저장"""
        query = """
        INSERT INTO recommendation_results (user_id, recommendations, processing_time, created_at)
        VALUES (:user_id, :recommendations, :processing_time, NOW())
        """
        self.execute_query(query, {
            "user_id": user_id,
            "recommendations": str(recommendations),
            "processing_time": processing_time
        })
    
    def save_model_inference(self, inference_result: dict):
        """모델 추론 결과 저장"""
        query = """
        INSERT INTO model_inferences (user_id, device_id, timestamp, predicted_power, 
                                    predicted_efficiency, confidence_score, feature_importance, created_at)
        VALUES (:user_id, :device_id, :timestamp, :predicted_power, :predicted_efficiency, 
                :confidence_score, :feature_importance, NOW())
        """
        self.execute_query(query, inference_result)

# 전역 데이터베이스 매니저 인스턴스
db_manager = DatabaseManager()
