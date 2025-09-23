# app/schemas/sliding_window.py   (새 파일)
from __future__ import annotations
from typing import List, Optional, Dict, Any
from datetime import date
from pydantic import BaseModel, Field

class DailySmartThingsPayload(BaseModel):
    device_id: str
    date: date
    hourly_wh: List[float] = Field(..., min_length=24, max_length=24)

class DailyMetadata(BaseModel):
    houseId: str
    houseType: int | str
    temperature: float
    windchill: float
    humidity: float
    appliances: Optional[List[Dict[str, Any]]] = None

class SlidingWindowItem(BaseModel):
    date: date
    hourly_wh: List[float] = Field(..., min_length=24, max_length=24)
    metadata: Optional[DailyMetadata] = None
