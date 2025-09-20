from __future__ import annotations
from typing import Any, Dict, List, Optional
from datetime import datetime, date
from pydantic import BaseModel, Field
from enum import Enum

class HouseTypeEnum(str, Enum):
    ONE = "ONE"          # 1인 가구
    TWO_THREE = "TWO_THREE"  # 2~3인
    FOUR_PLUS = "FOUR_PLUS"  # 4인 이상

class BaseTimestamped(BaseModel):
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None
