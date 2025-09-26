# app/services/mcp_exceptions.py  (또는 main.py 맨 위)
class MCPError(Exception):
    """MCP 관련 베이스 예외"""

class MCPConnectionError(MCPError):
    """MCP 서버 연결/타임아웃/네트워크 실패"""

class MCPProtocolError(MCPError):
    """MCP 프로토콜/엔드포인트 경로/호출 방식 오류"""

class MCPResponseError(MCPError):
    """MCP 응답 파싱/스키마 검증 오류"""
