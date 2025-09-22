from __future__ import annotations
from datetime import datetime
from pydantic import BaseModel
from .common import HouseTypeEnum

class UserInfo(BaseModel):
    user_id: str
    name: str
    family_size: int
    house_type: HouseTypeEnum | str
    region: str
    created_at: datetime
    updated_at: datetime
