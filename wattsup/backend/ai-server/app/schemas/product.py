from __future__ import annotations
from typing import Dict, Any
from datetime import datetime
from pydantic import BaseModel

class ProductInfo(BaseModel):
    product_id: str
    product_name: str
    category: str
    brand: str
    power_watts: float
    # 확인필요!!!
    # energy_efficiency: float 
    price: float
    release_date: datetime
    specifications: Dict[str, Any] = {}
    
