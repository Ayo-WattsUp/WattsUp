from __future__ import annotations
from typing import List, Optional
from datetime import datetime, date
from pydantic import BaseModel, Field

class ForecastResult(BaseModel):
    device_id: str
    date: date
    horizon_days: int = 1
    yhat_hourly: List[float]
    yhat_total_wh: float
    model_version: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
