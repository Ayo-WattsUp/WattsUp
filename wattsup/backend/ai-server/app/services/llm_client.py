# app/services/llm_client.py
from __future__ import annotations
import os, httpx, json, logging
from typing import Optional, Dict, Any
from app.core.config import settings
from pydantic.types import SecretStr

logger = logging.getLogger(__name__)
def _secret_to_str(v) -> str:
    if isinstance(v, SecretStr):
        return v.get_secret_value() or ""
    return "" if v is None else str(v)

class LLMClient:
    """
    간단 LLM 클라이언트.
    - provider: "anthropic" 
    - 환경변수/설정 우선순위:
        Anthropic: api_base=.../api.anthropic.com/v1, api_key, model
        
    """
    def __init__(self,
                 provider: Optional[str] = None,
                 api_base: Optional[str] = None,
                 api_key: Optional[str] = None,
                 model: Optional[str] = None):
        self.provider = (provider or "anthropic").lower()

        # 기본값: mcp_* 재사용 가능
        self.api_base = _secret_to_str(api_base or getattr(settings, "mcp_api_base", None) or "https://api.anthropic.com/v1").rstrip("/")
        # api_key는 우선순위: 인자 → settings.llm_api_key → settings.mcp_api_key
        key_src = api_key or getattr(settings, "mcp_api_key", None) or getattr(settings, "mcp_api_key", None)
        self.api_key = _secret_to_str(key_src)
        # model도 SecretStr 가능성 있으므로 정규화
        self.model = _secret_to_str(model or getattr(settings, "mcp_model", None))

        if not self.api_key or not self.model:
            raise RuntimeError("LLMClient 초기화 실패: api_key/model 누락")

    async def generate(self, system: str, user: str, max_tokens: int = 1024) -> str:
        if self.provider == "anthropic":
            return await self._anthropic_messages(system=system, user=user, max_tokens=max_tokens)
        else:
            raise ValueError(f"지원하지 않는 LLM provider: {self.provider}")

    async def _anthropic_messages(self, system: str, user: str, max_tokens: int) -> str:
        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
            "accept": "application/json",
        }
        body = {
            "model": self.model,
            "max_tokens": max_tokens,
            "system": system,
            "messages": [{"role": "user", "content": user}],
        }
        async with httpx.AsyncClient(timeout=60.0, follow_redirects=True) as client:
            r = await client.post(f"{self.api_base}/api.anthropic.com/v1/messages", headers=headers, json=body)
            r.raise_for_status()
            data = r.json()
            # Anthropic messages 응답: {content: [{type:"text", text:"..."}], ...}
            parts = (data.get("content") or [])
            if parts and isinstance(parts, list) and isinstance(parts[0], dict):
                return parts[0].get("text", "").strip()
            return ""

