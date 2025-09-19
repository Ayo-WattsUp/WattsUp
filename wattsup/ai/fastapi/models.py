"""
데이터 모델 정의
ERD 확정되면 수정!!!!!!!!
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
from datetime import datetime

class UserInfo(BaseModel):
    """사용자 정보 모델"""
    user_id: str
    name: str
    family_size: int
    house_type: str
    region: str
    created_at: datetime
    updated_at: datetime

class ProductInfo(BaseModel):
    """제품 정보 모델"""
    product_id: str
    name: str
    category: str
    brand: str
    power_consumption: float
    energy_efficiency: float
    price: float
    features: Dict[str, Any]
    created_at: datetime

class FeatureImportance(BaseModel):
    """피쳐 중요도 모델"""
    user_id: str
    feature_name: str
    importance_score: float
    time_importance: float
    created_at: datetime

class UserPreference(BaseModel):
    """사용자 선호도 모델"""
    user_id: str
    preference_type: str
    preference_value: str
    weight: float
    created_at: datetime



class RecommendationRunRequest(BaseModel):
    """
    추천 생성 실행 요청 모델
    user_id 추가해야할 듯!!!!!!!!!
    """
    device_id: str
    price_range_percent: Optional[float] = None  # ±% 범위
    custom_price_min: Optional[float] = None
    custom_price_max: Optional[float] = None
    criteria: str = "전력효율"  # 수명/전력효율/가격

class ProductRecommendation(BaseModel):
    """제품 추천 결과 모델"""
    product_id: str
    product_name: str
    category: str
    brand: str
    predicted_power_consumption: float
    predicted_energy_efficiency: float
    recommendation_score: float
    reasoning: str

class RecommendationResponse(BaseModel):
    """제품 추천 응답 모델"""
    user_id: str
    recommendations: List[ProductRecommendation]
    generated_at: datetime
    processing_time: float

class RealTimeData(BaseModel):
    """실시간 데이터 모델"""
    user_id: str
    device_id: str
    timestamp: datetime
    active_power: float
    voltage: float
    current: float
    power_factor: float

class ModelInferenceResult(BaseModel):
    """모델 추론 결과 모델"""
    user_id: str
    device_id: str
    timestamp: datetime
    predicted_power: float
    predicted_efficiency: float
    confidence_score: float
    feature_importance: Dict[str, float]

# 사용자 메타데이터 관련 모델들
class ApplianceInfo(BaseModel):
    """가전기기 정보 모델"""
    name: str
    power_consumption: float
    energy_efficiency: float
    active_inactive: List[str]  # 활성/비활성 시간 범위 배열

class WeatherData(BaseModel):
    """날씨 데이터 모델"""
    temperature: float
    windchill: float
    humidity: float

class UserMetadata(BaseModel):
    """사용자 메타데이터 모델"""
    houseId: str
    houseType: str  # "ONE" | "TWO_THREE" | "FOUR_PLUS"
    appliances: List[ApplianceInfo]
    temperature: float
    windchill: float
    humidity: float
    updated_at: datetime

class UserMetadataRequest(BaseModel):
    """사용자 메타데이터 요청 모델"""
    houseId: str
    houseType: str
    appliances: List[ApplianceInfo]
    temperature: float
    windchill: float
    humidity: float

class UserMetadataResponse(BaseModel):
    """사용자 메타데이터 응답 모델"""
    status: str
    message: str
    data: Optional[UserMetadata] = None
    cached: bool = False
    timestamp: datetime

class AllUsersMetadataResponse(BaseModel):
    """모든 사용자 메타데이터 응답 모델"""
    users: List[UserMetadata]
    total_count: int
    timestamp: datetime

class AllUsersMetadataRequest(BaseModel):
    """모든 사용자 메타데이터 요청 모델 (외부 API에서 받는 형태)"""
    users: List[UserMetadata]

class DailySmartThingsPayload(BaseModel):
    device_id: str
    date: date
    hourly_wh: List[float] = Field(..., min_length=24, max_length=24)

class DailyMetadata(BaseModel):
    houseId: str
    houseType: int
    temperature: float
    windchill: float
    humidity: float
    appliances: Optional[List[Dict[str, Any]]] = None  # 유연성 유지

class SlidingWindowItem(BaseModel):
    date: date
    hourly_wh: List[float] = Field(..., min_length=24, max_length=24)
    metadata: Optional[DailyMetadata] = None

class ForecastResult(BaseModel):
    device_id: str
    date: date                       # 예측 기준일(다음날 예측이면 기준일 = 윈도우 마지막날)
    horizon_days: int = 1            # 기본 1일 예측
    yhat_hourly: List[float]         # 길이 24
    yhat_total_wh: float
    model_version: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)