from __future__ import annotations
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel

class RecommendationRunRequest(BaseModel):
    device_id: str
    price_range_percent: Optional[float] = None
    custom_price_min: Optional[float] = None
    custom_price_max: Optional[float] = None
    criteria: str = "전력효율"

class ProductRecommendation(BaseModel):
    product_id: str
    product_name: str
    category: str
    brand: str
    predicted_power_consumption: float
    predicted_energy_efficiency: float
    recommendation_score: float
    reasoning: str

class RecommendationResponse(BaseModel):
    user_id: str
    recommendations: List[ProductRecommendation]
    generated_at: datetime
    processing_time: float
