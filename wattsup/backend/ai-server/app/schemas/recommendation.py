# app/schemas/recommendation.py

from __future__ import annotations
from pydantic import BaseModel, Field
from typing import Optional

class MCPRecommendationRequest(BaseModel):
    userId: str = Field(..., description="사용자 ID")
    deviceId: str = Field(..., description="디바이스 ID")
    # 비즈니스 서버가 보내는 'category'를 허용 (deviceType과 동의어)
    deviceType: str = Field(None, description="디바이스 타입 힌트 (e.g., TV, fridge)")
    category: Optional[str] = Field(
        None,
        description="비즈니스 서버에서 보내는 디바이스 카테고리 (deviceType과 동일 의미)"
    )

    class Config:
        # 요청 본문에 'category'만 와도 파싱되게 허용
        populate_by_name = True
        extra = "ignore"  # 혹시 모를 추가 필드가 와도 무시

class MCPRecommendationResponse(BaseModel):
    productId: str
    score: float
    rationale: str
