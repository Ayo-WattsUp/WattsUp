from __future__ import annotations
from typing import Dict, Any
from datetime import datetime
from pydantic import BaseModel

class ProductInfo(BaseModel):
    product_id: str
    name: str
    category: str
    brand: str
    power_consumption: float
    energy_efficiency: float
    price: float
    features: Dict[str, Any] = {}
    created_at: datetime
