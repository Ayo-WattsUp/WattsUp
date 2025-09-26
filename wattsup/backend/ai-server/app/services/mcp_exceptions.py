class MCPError(Exception):
    """MCP 관련 베이스 예외"""

class MCPConnectionError(MCPError):
    """네트워크, DNS, 연결, 타임아웃 등 연결 실패"""

class MCPProtocolError(MCPError):
    """HTTP 상태(4xx/5xx), URL 형식, 프로토콜 위반 등"""
    def __init__(self, message: str, status_code: int | None = None):
        super().__init__(message)
        self.status_code = status_code

class MCPResponseError(MCPError):
    """응답 파싱/스키마 검증/형식 불일치 등"""
