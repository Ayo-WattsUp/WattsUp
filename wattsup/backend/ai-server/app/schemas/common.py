# app/schemas/common.py
from __future__ import annotations
from typing import Any, Dict, Optional
from datetime import datetime
from pydantic import BaseModel, Field
from enum import Enum


class HouseTypeEnum(str, Enum):
    ONE = "ONE"                # 1인 가구
    TWO_THREE = "TWO_THREE"    # 2~3인 가구
    FOUR_PLUS = "FOUR_PLUS"    # 4인 이상


class BaseTimestamped(BaseModel):
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


# class RealTimeData(BaseModel):
#     """실시간(스트리밍) 계측 단건"""
#     user_id: str
#     device_id: str
#     timestamp: datetime
#     active_power: float
#     voltage: float
#     current: float
#     power_factor: float


class ModelInferenceResult(BaseModel):
    """실시간 추론 결과(옵션 저장용)"""
    user_id: str
    device_id: str
    timestamp: datetime
    predicted_power: float
    predicted_efficiency: float
    confidence_score: float
    feature_importance: Dict[str, float]


# class FeatureImportance(BaseTimestamped):
#     """사용자별 피처 중요도(옵션)"""
#     user_id: str
#     feature_name: str
#     importance_score: float
#     time_importance: float


# class UserPreference(BaseTimestamped):
#     """사용자 선호도(옵션)"""
#     user_id: str
#     preference_type: str
#     preference_value: str
#     weight: float
