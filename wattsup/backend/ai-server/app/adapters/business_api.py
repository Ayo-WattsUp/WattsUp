"""
외부 API 클라이언트
사용자 메타데이터를 외부 API에서 가져오는 기능
"""
import aiohttp
import logging
from typing import Optional, Dict, Any, List
from datetime import datetime
from app.schemas import UserMetadata, ApplianceInfo, UserMetadataRequest
from app.core.config import settings

logger = logging.getLogger(__name__)

class ExternalUserMetadataClient:
    """외부 사용자 메타데이터 API 클라이언트"""
    
    def __init__(self, base_url: str = None, api_key: str = None):
        """클라이언트 초기화"""
        self.base_url = (base_url or settings.business_server_url).rstrip('/')
        self.api_key = api_key or settings.business_server_api_key
        self.timeout = aiohttp.ClientTimeout(total=30)
    
    async def get_user_metadata(self, house_id: str) -> Optional[UserMetadata]:
        """외부 API에서 사용자 메타데이터 조회"""
        try:
            url = f"{self.base_url}/api/users/{house_id}/metadata"
            headers = {}
            
            if self.api_key:
                headers["Authorization"] = f"Bearer {self.api_key}"
            
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        return self._parse_user_metadata(data)
                    elif response.status == 404:
                        logger.warning(f"사용자 메타데이터를 찾을 수 없음: {house_id}")
                        return None
                    else:
                        logger.error(f"외부 API 오류: {response.status} - {await response.text()}")
                        return None
                        
        except aiohttp.ClientError as e:
            logger.error(f"외부 API 연결 오류: {str(e)}")
            return None
        except Exception as e:
            logger.error(f"사용자 메타데이터 조회 오류: {str(e)}")
            return None
    
    async def get_all_users_metadata(self) -> List[UserMetadata]:
        """모든 사용자의 메타데이터 조회 (비즈니스 서버에서 한 번에)"""
        try:
            url = f"{self.base_url}/api/users/metadata/all"
            headers = {}
            
            if self.api_key:
                headers["Authorization"] = f"Bearer {self.api_key}"
            
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        return self._parse_users_metadata_list(data)
                    else:
                        logger.error(f"외부 API 오류: {response.status} - {await response.text()}")
                        return []
                        
        except aiohttp.ClientError as e:
            logger.error(f"외부 API 연결 오류: {str(e)}")
            return []
        except Exception as e:
            logger.error(f"모든 사용자 메타데이터 조회 오류: {str(e)}")
            return []
    
    async def get_all_users_with_weather(self) -> List[UserMetadata]:
        """모든 사용자 메타데이터와 날씨 데이터를 한 번에 조회"""
        try:
            url = f"{self.base_url}/api/users/metadata/all"
            headers = {}
            
            if self.api_key:
                headers["Authorization"] = f"Bearer {self.api_key}"
            
            async with aiohttp.ClientSession(timeout=self.timeout) as session:
                async with session.get(url, headers=headers) as response:
                    if response.status == 200:
                        data = await response.json()
                        return self._parse_users_metadata_list(data)
                    else:
                        logger.error(f"외부 API 오류: {response.status} - {await response.text()}")
                        return []
                        
        except aiohttp.ClientError as e:
            logger.error(f"외부 API 연결 오류: {str(e)}")
            return []
        except Exception as e:
            logger.error(f"모든 사용자 메타데이터 조회 오류: {str(e)}")
            return []
    
    def _parse_user_metadata(self, data: Dict[str, Any]) -> Optional[UserMetadata]:
        """외부 API 응답을 UserMetadata 객체로 변환"""
        try:
            # 외부 API 응답 구조에 맞게 파싱
            appliances = []
            for appliance_data in data.get("appliances", []):
                appliance = ApplianceInfo(
                    name=appliance_data.get("name", ""),
                    power_consumption=appliance_data.get("power_consumption", 0.0),
                    energy_efficiency=appliance_data.get("energy_efficiency", 0.0),
                    active_inactive=appliance_data.get("active_inactive", False)
                )
                appliances.append(appliance)
            
            metadata = UserMetadata(
                houseId=data.get("houseId", ""),
                houseType=data.get("houseType", "ONE"),
                appliances=appliances,
                temperature=data.get("temperature", 20.0),
                windchill=data.get("windchill", 18.0),
                humidity=data.get("humidity", 60.0),
                updated_at=datetime.now()
            )
            
            return metadata
            
        except Exception as e:
            logger.error(f"사용자 메타데이터 파싱 오류: {str(e)}")
            return None
    
    def _parse_users_metadata_list(self, data: Dict[str, Any]) -> List[UserMetadata]:
        """외부 API 응답을 UserMetadata 리스트로 변환"""
        try:
            # 비즈니스 서버에서 받는 형태: 직접 사용자 배열
            if isinstance(data, list):
                users_data = data
            else:
                users_data = data.get("users", [])
            
            metadata_list = []
            
            for user_data in users_data:
                metadata = self._parse_user_metadata(user_data)
                if metadata:
                    metadata_list.append(metadata)
            
            return metadata_list
            
        except Exception as e:
            logger.error(f"사용자 메타데이터 리스트 파싱 오류: {str(e)}")
            return []
    
    async def health_check(self) -> bool:
        """외부 API 헬스 체크"""
        try:
            url = f"{self.base_url}/health"
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as session:
                async with session.get(url) as response:
                    return response.status == 200
        except Exception as e:
            logger.error(f"외부 API 헬스 체크 오류: {str(e)}")
            return False

# 전역 클라이언트 인스턴스
external_api_client = ExternalUserMetadataClient()
