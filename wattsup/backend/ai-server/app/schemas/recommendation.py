from __future__ import annotations
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel


# 새로운 MCP 추천 요청/응답 스키마
class MCPRecommendationRequest(BaseModel):
    """MCP 추천 트리거 요청"""
    userId: int
    deviceId: int
    deviceType: str
    # device type은 tool에서 DB에서 조회 후 동일 type만 확인

class MCPRecommendationResponse(BaseModel):
    """MCP 추천 결과 응답"""
    productId: str
    score: float
    rationale: str