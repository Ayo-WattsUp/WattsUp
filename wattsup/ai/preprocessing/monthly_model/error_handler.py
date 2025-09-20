#!/usr/bin/env python3
"""
에러 처리 및 예외 상황 대응 스크립트
- 각 단계별 실패 시 롤백 및 복구 방안
- 로깅 및 디버깅 정보 제공
"""

import os
import sys
import json
import logging
import traceback
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Tuple, Optional, Any

class ErrorHandler:
    """에러 처리 클래스"""
    
    def __init__(self, base_dir: str = "."):
        self.base_dir = Path(base_dir)
        self.log_dir = self.base_dir / "logs"
        self.backup_dir = self.base_dir / "backups"
        
        # 디렉토리 생성
        self.log_dir.mkdir(exist_ok=True)
        self.backup_dir.mkdir(exist_ok=True)
        
        # 로깅 설정
        self._setup_logging()
    
    def _setup_logging(self):
        """로깅 설정"""
        log_file = self.log_dir / f"pipeline_error_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
        
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(log_file, encoding='utf-8'),
                logging.StreamHandler(sys.stdout)
            ]
        )
        
        self.logger = logging.getLogger(__name__)
        self.logger.info(f"에러 핸들러 초기화 완료. 로그 파일: {log_file}")
    
    def handle_training_error(self, error: Exception, context: Dict) -> Dict:
        """모델 학습 에러 처리"""
        self.logger.error(f"모델 학습 에러 발생: {str(error)}")
        self.logger.error(f"에러 컨텍스트: {context}")
        
        error_info = {
            'error_type': 'training_error',
            'error_message': str(error),
            'context': context,
            'timestamp': datetime.now().isoformat(),
            'recovery_actions': []
        }
        
        try:
            # 1. 부분적으로 생성된 파일 정리
            models_dir = self.base_dir / "models"
            if models_dir.exists():
                for file_path in models_dir.glob("*.pth"):
                    if file_path.stat().st_size < 1024:  # 1KB 미만의 파일은 불완전한 것으로 간주
                        file_path.unlink()
                        error_info['recovery_actions'].append(f"불완전한 모델 파일 삭제: {file_path}")
                        self.logger.info(f"불완전한 모델 파일 삭제: {file_path}")
            
            # 2. GPU 메모리 정리
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
                error_info['recovery_actions'].append("GPU 메모리 정리")
                self.logger.info("GPU 메모리 정리 완료")
            
            # 3. 학습 재시도 권장사항
            error_info['recovery_actions'].append("학습 재시도 권장")
            error_info['recommendations'] = [
                "GPU 메모리 부족 시 배치 크기 감소",
                "데이터 경로 확인",
                "모델 파라미터 조정"
            ]
            
        except Exception as recovery_error:
            self.logger.error(f"복구 작업 중 에러 발생: {str(recovery_error)}")
            error_info['recovery_actions'].append(f"복구 작업 실패: {str(recovery_error)}")
        
        return error_info
    
    def handle_extraction_error(self, error: Exception, context: Dict) -> Dict:
        """보정치 추출 에러 처리"""
        self.logger.error(f"보정치 추출 에러 발생: {str(error)}")
        self.logger.error(f"에러 컨텍스트: {context}")
        
        error_info = {
            'error_type': 'extraction_error',
            'error_message': str(error),
            'context': context,
            'timestamp': datetime.now().isoformat(),
            'recovery_actions': []
        }
        
        try:
            # 1. 불완전한 캐시 파일 정리
            cache_dir = self.base_dir / "calibration_cache"
            if cache_dir.exists():
                for subdir in ['attention_patterns', 'feature_importance', 'calibration_weights', 'appliance_patterns']:
                    subdir_path = cache_dir / subdir
                    if subdir_path.exists():
                        for file_path in subdir_path.glob("*.json"):
                            try:
                                with open(file_path, 'r', encoding='utf-8') as f:
                                    json.load(f)
                            except json.JSONDecodeError:
                                file_path.unlink()
                                error_info['recovery_actions'].append(f"손상된 JSON 파일 삭제: {file_path}")
                                self.logger.info(f"손상된 JSON 파일 삭제: {file_path}")
            
            # 2. 모델 파일 존재 여부 확인
            model_file = self.base_dir / "models" / "trained_tft_model.pth"
            if not model_file.exists():
                error_info['recovery_actions'].append("모델 파일이 없음 - 1단계 재실행 필요")
                error_info['recommendations'] = ["1단계 모델 학습을 먼저 실행하세요"]
            else:
                error_info['recommendations'] = [
                    "모델 파일 경로 확인",
                    "데이터 전처리 단계 확인",
                    "TFT Explainer 설정 검토"
                ]
            
        except Exception as recovery_error:
            self.logger.error(f"복구 작업 중 에러 발생: {str(recovery_error)}")
            error_info['recovery_actions'].append(f"복구 작업 실패: {str(recovery_error)}")
        
        return error_info
    
    def handle_validation_error(self, error: Exception, context: Dict) -> Dict:
        """보정치 검증 에러 처리"""
        self.logger.error(f"보정치 검증 에러 발생: {str(error)}")
        self.logger.error(f"에러 컨텍스트: {context}")
        
        error_info = {
            'error_type': 'validation_error',
            'error_message': str(error),
            'context': context,
            'timestamp': datetime.now().isoformat(),
            'recovery_actions': []
        }
        
        try:
            # 1. 테스트 데이터 확인
            test_data_dir = self.base_dir / "test_data"
            if not test_data_dir.exists():
                error_info['recovery_actions'].append("테스트 데이터 디렉토리가 없음")
                error_info['recommendations'] = ["테스트 데이터를 준비하세요"]
            else:
                # 2. 보정치 캐시 확인
                cache_dir = self.base_dir / "calibration_cache"
                if not cache_dir.exists():
                    error_info['recovery_actions'].append("보정치 캐시가 없음 - 2단계 재실행 필요")
                    error_info['recommendations'] = ["2단계 보정치 추출을 먼저 실행하세요"]
                else:
                    error_info['recommendations'] = [
                        "보정치 캐시 데이터 검증",
                        "테스트 데이터 형식 확인",
                        "성능 평가 메트릭 설정 검토"
                    ]
            
        except Exception as recovery_error:
            self.logger.error(f"복구 작업 중 에러 발생: {str(recovery_error)}")
            error_info['recovery_actions'].append(f"복구 작업 실패: {str(recovery_error)}")
        
        return error_info
    
    def create_backup(self, step: str) -> str:
        """단계별 백업 생성"""
        try:
            backup_timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            backup_path = self.backup_dir / f"{step}_backup_{backup_timestamp}"
            backup_path.mkdir(exist_ok=True)
            
            # 관련 파일들 백업
            if step == "training":
                models_dir = self.base_dir / "models"
                if models_dir.exists():
                    self._copy_directory(models_dir, backup_path / "models")
            
            elif step == "extraction":
                cache_dir = self.base_dir / "calibration_cache"
                if cache_dir.exists():
                    self._copy_directory(cache_dir, backup_path / "calibration_cache")
            
            elif step == "validation":
                reports_dir = self.base_dir / "reports"
                if reports_dir.exists():
                    self._copy_directory(reports_dir, backup_path / "reports")
            
            self.logger.info(f"{step} 단계 백업 생성: {backup_path}")
            return str(backup_path)
            
        except Exception as e:
            self.logger.error(f"백업 생성 실패: {str(e)}")
            return ""
    
    def _copy_directory(self, src: Path, dst: Path):
        """디렉토리 복사"""
        import shutil
        shutil.copytree(src, dst)
    
    def rollback_step(self, step: str) -> bool:
        """단계별 롤백"""
        try:
            if step == "training":
                # 모델 파일 삭제
                models_dir = self.base_dir / "models"
                if models_dir.exists():
                    for file_path in models_dir.glob("*.pth"):
                        file_path.unlink()
                    self.logger.info("모델 파일 롤백 완료")
            
            elif step == "extraction":
                # 보정치 캐시 삭제
                cache_dir = self.base_dir / "calibration_cache"
                if cache_dir.exists():
                    import shutil
                    shutil.rmtree(cache_dir)
                    self.logger.info("보정치 캐시 롤백 완료")
            
            elif step == "validation":
                # 검증 리포트 삭제
                reports_dir = self.base_dir / "reports"
                if reports_dir.exists():
                    for file_path in reports_dir.glob("validation_*.json"):
                        file_path.unlink()
                    self.logger.info("검증 리포트 롤백 완료")
            
            return True
            
        except Exception as e:
            self.logger.error(f"롤백 실패: {str(e)}")
            return False
    
    def generate_error_report(self, error_info: Dict) -> str:
        """에러 리포트 생성"""
        report_path = self.base_dir / "reports" / f"error_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        # 리포트 디렉토리 생성
        report_path.parent.mkdir(exist_ok=True)
        
        with open(report_path, 'w', encoding='utf-8') as f:
            json.dump(error_info, f, ensure_ascii=False, indent=2)
        
        self.logger.info(f"에러 리포트 생성: {report_path}")
        return str(report_path)

def main():
    """메인 함수"""
    print("에러 핸들러 테스트")
    
    # 에러 핸들러 초기화
    handler = ErrorHandler()
    
    # 테스트 에러 처리
    test_error = Exception("테스트 에러")
    test_context = {"step": "training", "file": "model.pth"}
    
    error_info = handler.handle_training_error(test_error, test_context)
    report_path = handler.generate_error_report(error_info)
    
    print(f"에러 처리 완료! 리포트: {report_path}")

if __name__ == "__main__":
    main()
