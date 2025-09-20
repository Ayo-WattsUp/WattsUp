from __future__ import annotations
from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from .common import HouseTypeEnum

class ApplianceInfo(BaseModel):
    name: str
    power_consumption: float
    energy_efficiency: float
    # 학습코드와 일치: 사용 시간대를 정수 시간 리스트로 수신
    active_inactive: List[int]  # e.g. [1, 15, 20]

class UserMetadata(BaseModel):
    houseId: str
    houseType: HouseTypeEnum | int | str  # 외부에서 int/str이 와도 받기
    appliances: List[ApplianceInfo]
    temperature: float
    windchill: float
    humidity: float
    updated_at: datetime

class UserMetadataRequest(BaseModel):
    houseId: str
    houseType: HouseTypeEnum | int | str
    appliances: List[ApplianceInfo]
    temperature: float
    windchill: float
    humidity: float

class UserMetadataResponse(BaseModel):
    status: str
    message: str
    data: Optional[UserMetadata] = None
    cached: bool = False
    timestamp: datetime

class AllUsersMetadataResponse(BaseModel):
    users: List[UserMetadata]
    total_count: int
    timestamp: datetime

class AllUsersMetadataRequest(BaseModel):
    users: List[UserMetadata]
