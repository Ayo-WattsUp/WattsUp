"""
실시간 데이터 처리 및 모델 추론
"""
import asyncio
import logging
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
import json
from dataclasses import dataclass
from queue import Queue, Empty
import threading
import time

from models import RealTimeData, ModelInferenceResult
from ml_model import power_model
from database import db_manager
from config import settings

logger = logging.getLogger(__name__)

@dataclass
class ProcessingConfig:
    """실시간 처리 설정"""
    batch_size: int = 100
    processing_interval: float = 1.0  # 초
    max_queue_size: int = 10000
    enable_persistence: bool = True

class RealTimeDataProcessor:
    """실시간 데이터 처리기"""
    
    def __init__(self, config: ProcessingConfig = None):
        self.config = config or ProcessingConfig()
        self.data_queue = Queue(maxsize=self.config.max_queue_size)
        self.is_running = False
        self.processing_thread = None
        self.model_cache = {}
        self.user_stats = {}
        
    def start(self):
        """실시간 처리 시작"""
        if self.is_running:
            logger.warning("실시간 처리가 이미 실행 중입니다.")
            return
        
        self.is_running = True
        self.processing_thread = threading.Thread(target=self._processing_loop, daemon=True)
        self.processing_thread.start()
        logger.info("실시간 데이터 처리 시작")
    
    def stop(self):
        """실시간 처리 중지"""
        self.is_running = False
        if self.processing_thread:
            self.processing_thread.join(timeout=5.0)
        logger.info("실시간 데이터 처리 중지")
    
    def add_data(self, data: RealTimeData):
        """실시간 데이터 추가"""
        try:
            self.data_queue.put_nowait(data)
        except:
            logger.warning(f"데이터 큐가 가득참. 데이터 드롭: {data.user_id}")
    
    def _processing_loop(self):
        """실시간 처리 루프"""
        batch = []
        last_process_time = time.time()
        
        while self.is_running:
            try:
                # 큐에서 데이터 수집
                try:
                    data = self.data_queue.get_nowait()
                    batch.append(data)
                except Empty:
                    pass
                
                current_time = time.time()
                
                # 배치 크기 또는 시간 간격에 도달하면 처리
                if (len(batch) >= self.config.batch_size or 
                    (batch and current_time - last_process_time >= self.config.processing_interval)):
                    
                    if batch:
                        self._process_batch(batch)
                        batch = []
                        last_process_time = current_time
                
                # 짧은 대기
                time.sleep(0.01)
                
            except Exception as e:
                logger.error(f"실시간 처리 루프 오류: {str(e)}")
                time.sleep(0.1)
    
    def _process_batch(self, batch: List[RealTimeData]):
        """배치 데이터 처리"""
        try:
            logger.info(f"배치 처리 시작: {len(batch)}개 데이터")
            
            # 사용자별로 그룹화
            user_groups = {}
            for data in batch:
                if data.user_id not in user_groups:
                    user_groups[data.user_id] = []
                user_groups[data.user_id].append(data)
            
            # 사용자별 처리
            for user_id, user_data in user_groups.items():
                self._process_user_data(user_id, user_data)
            
            logger.info(f"배치 처리 완료: {len(batch)}개 데이터")
            
        except Exception as e:
            logger.error(f"배치 처리 오류: {str(e)}")
    
    def _process_user_data(self, user_id: str, data_list: List[RealTimeData]):
        """사용자별 데이터 처리"""
        try:
            # 사용자 통계 업데이트
            self._update_user_stats(user_id, data_list)
            
            # 각 데이터에 대해 모델 추론 수행
            for data in data_list:
                inference_result = self._run_model_inference(data)
                
                # 결과 저장
                if self.config.enable_persistence and inference_result:
                    self._save_inference_result(inference_result)
            
        except Exception as e:
            logger.error(f"사용자 {user_id} 데이터 처리 오류: {str(e)}")
    
    def _update_user_stats(self, user_id: str, data_list: List[RealTimeData]):
        """사용자 통계 업데이트"""
        if user_id not in self.user_stats:
            self.user_stats[user_id] = {
                'total_power': 0.0,
                'data_count': 0,
                'last_update': datetime.now(),
                'devices': set()
            }
        
        stats = self.user_stats[user_id]
        for data in data_list:
            stats['total_power'] += data.active_power
            stats['data_count'] += 1
            stats['devices'].add(data.device_id)
        
        stats['last_update'] = datetime.now()
    
    def _run_model_inference(self, data: RealTimeData) -> Optional[ModelInferenceResult]:
        """모델 추론 실행"""
        try:
            # 피쳐 생성
            features = {
                'active_power': data.active_power,
                'voltage': data.voltage,
                'current': data.current,
                'power_factor': data.power_factor,
                'hour': data.timestamp.hour,
                'day_of_week': data.timestamp.weekday(),
                'month': data.timestamp.month,
                'temperature': 20.0,  # 실제로는 외부 API에서 가져와야 함
                'humidity': 50.0      # 실제로는 외부 API에서 가져와야 함
            }
            
            # 모델 예측
            predicted_power, predicted_efficiency, feature_importance = power_model.predict(features)
            
            # 신뢰도 점수 계산 (간단한 휴리스틱)
            confidence_score = min(1.0, max(0.0, 1.0 - abs(data.active_power - predicted_power) / data.active_power))
            
            return ModelInferenceResult(
                user_id=data.user_id,
                device_id=data.device_id,
                timestamp=data.timestamp,
                predicted_power=predicted_power,
                predicted_efficiency=predicted_efficiency,
                confidence_score=confidence_score,
                feature_importance=feature_importance
            )
            
        except Exception as e:
            logger.error(f"모델 추론 오류: {str(e)}")
            return None
    
    def _save_inference_result(self, result: ModelInferenceResult):
        """추론 결과 저장"""
        try:
            inference_data = {
                'user_id': result.user_id,
                'device_id': result.device_id,
                'timestamp': result.timestamp,
                'predicted_power': result.predicted_power,
                'predicted_efficiency': result.predicted_efficiency,
                'confidence_score': result.confidence_score,
                'feature_importance': json.dumps(result.feature_importance)
            }
            
            db_manager.save_model_inference(inference_data)
            
        except Exception as e:
            logger.error(f"추론 결과 저장 오류: {str(e)}")
    
    def get_user_stats(self, user_id: str) -> Optional[Dict[str, Any]]:
        """사용자 통계 조회"""
        if user_id not in self.user_stats:
            return None
        
        stats = self.user_stats[user_id].copy()
        stats['devices'] = list(stats['devices'])
        return stats
    
    def get_processing_status(self) -> Dict[str, Any]:
        """처리 상태 조회"""
        return {
            'is_running': self.is_running,
            'queue_size': self.data_queue.qsize(),
            'active_users': len(self.user_stats),
            'total_processed': sum(stats['data_count'] for stats in self.user_stats.values())
        }

class RealTimeDataCollector:
    """실시간 데이터 수집기 (시뮬레이션용)"""
    
    def __init__(self, processor: RealTimeDataProcessor):
        self.processor = processor
        self.is_running = False
        self.collection_thread = None
    
    def start_simulation(self, user_ids: List[str], devices_per_user: int = 3):
        """시뮬레이션 데이터 수집 시작"""
        if self.is_running:
            return
        
        self.is_running = True
        self.collection_thread = threading.Thread(
            target=self._simulation_loop, 
            args=(user_ids, devices_per_user),
            daemon=True
        )
        self.collection_thread.start()
        logger.info(f"시뮬레이션 데이터 수집 시작: {len(user_ids)}명 사용자")
    
    def stop_simulation(self):
        """시뮬레이션 중지"""
        self.is_running = False
        if self.collection_thread:
            self.collection_thread.join(timeout=2.0)
        logger.info("시뮬레이션 데이터 수집 중지")
    
    def _simulation_loop(self, user_ids: List[str], devices_per_user: int):
        """시뮬레이션 루프"""
        import random
        
        while self.is_running:
            try:
                for user_id in user_ids:
                    for device_idx in range(devices_per_user):
                        device_id = f"device_{device_idx}"
                        
                        # 시뮬레이션 데이터 생성
                        data = RealTimeData(
                            user_id=user_id,
                            device_id=device_id,
                            timestamp=datetime.now(),
                            active_power=random.uniform(100, 2000),
                            voltage=random.uniform(210, 230),
                            current=random.uniform(0.5, 10.0),
                            power_factor=random.uniform(0.8, 1.0)
                        )
                        
                        self.processor.add_data(data)
                
                time.sleep(1.0)  # 1초마다 데이터 생성
                
            except Exception as e:
                logger.error(f"시뮬레이션 루프 오류: {str(e)}")
                time.sleep(1.0)

# 전역 인스턴스들
realtime_processor = RealTimeDataProcessor()
data_collector = RealTimeDataCollector(realtime_processor)
