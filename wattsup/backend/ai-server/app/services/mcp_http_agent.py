#app/services/mcp_http_agent.py

import asyncio, json, os, logging
from typing import Any, Dict
from app.adapters.mcp_tools import mcp_tools
from app.core.config import settings


MCP_API_KEY = settings.mcp_api_key
MCP_MODEL = settings.mcp_model
MCP_API_BASE = settings.mcp_api_base

async def mcp_http_agent(content):
    allowed_tools = [tool.name for tool in mcp_tools.tools] if tools else [ ]
    print(allowed_tools)

    headers = {
        "x-api-key": MCP_API_KEY,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "mcp-client-2025-04-04",
        "content-type": "application/json",
        "accept": "application/json",
    }

    messages = [
        {"role": "user", "content": content}
    ]