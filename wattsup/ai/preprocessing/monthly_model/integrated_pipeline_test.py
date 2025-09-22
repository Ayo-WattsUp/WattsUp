#!/usr/bin/env python3
"""
통합 파이프라인 테스트 스크립트
- 모델 학습 → 보정치 추출 → 보정치 검증 순서로 실행
- 각 단계별 성공/실패 상태 모니터링
- 최종 결과 리포트 생성
"""

import os
import sys
import time
import json
import subprocess
import traceback
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Tuple, Optional

class PipelineTester:
    """파이프라인 테스트 클래스"""
    
    def __init__(self, base_dir: str = "."):
        self.base_dir = Path(base_dir)
        self.results = {}
        self.start_time = datetime.now()
        
        # 파일 경로 설정
        self.training_notebook = self.base_dir / "multi_channel_power_prediction_clean.ipynb"
        self.extraction_notebook = self.base_dir / "household_calibration_extraction.ipynb"
        self.validation_notebook = self.base_dir / "calibration_validation.ipynb"
        
        # 출력 디렉토리 설정
        self.models_dir = self.base_dir / "models"
        self.cache_dir = self.base_dir / "calibration_cache"
        self.reports_dir = self.base_dir / "reports"
        
        # 디렉토리 생성
        self._create_directories()
    
    def _create_directories(self):
        """필요한 디렉토리 생성"""
        directories = [self.models_dir, self.cache_dir, self.reports_dir]
        for directory in directories:
            directory.mkdir(exist_ok=True)
            print(f"디렉토리 생성: {directory}")
    
    def run_notebook(self, notebook_path: Path, timeout: int = 1800) -> Tuple[bool, str]:
        """노트북 실행"""
        print(f"\n{'='*50}")
        print(f"노트북 실행: {notebook_path.name}")
        print(f"{'='*50}")
        
        try:
            # jupyter nbconvert를 사용하여 노트북 실행
            cmd = [
                "jupyter", "nbconvert", 
                "--to", "notebook",
                "--execute",
                "--ExecutePreprocessor.timeout=" + str(timeout),
                "--ExecutePreprocessor.kernel_name=python3",
                str(notebook_path)
            ]
            
            result = subprocess.run(
                cmd, 
                capture_output=True, 
                text=True, 
                timeout=timeout
            )
            
            if result.returncode == 0:
                print(f"✅ {notebook_path.name} 실행 성공")
                return True, "실행 성공"
            else:
                print(f"❌ {notebook_path.name} 실행 실패")
                print(f"에러: {result.stderr}")
                return False, result.stderr
                
        except subprocess.TimeoutExpired:
            print(f"⏰ {notebook_path.name} 실행 시간 초과")
            return False, "실행 시간 초과"
        except Exception as e:
            print(f"❌ {notebook_path.name} 실행 중 예외 발생: {str(e)}")
            return False, str(e)
    
    def check_file_exists(self, file_path: Path, description: str) -> bool:
        """파일 존재 여부 확인"""
        if file_path.exists():
            print(f"✅ {description}: {file_path}")
            return True
        else:
            print(f"❌ {description}: {file_path} (파일 없음)")
            return False
    
    def check_directory_not_empty(self, dir_path: Path, description: str) -> bool:
        """디렉토리 비어있지 않은지 확인"""
        if dir_path.exists() and any(dir_path.iterdir()):
            file_count = len(list(dir_path.iterdir()))
            print(f"✅ {description}: {dir_path} ({file_count}개 파일)")
            return True
        else:
            print(f"❌ {description}: {dir_path} (비어있음)")
            return False
    
    def test_step1_training(self) -> Dict:
        """1단계: 모델 학습 테스트"""
        print(f"\n{'='*60}")
        print("1단계: 모델 학습 테스트")
        print(f"{'='*60}")
        
        step_results = {
            'step': 'training',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': []
        }
        
        try:
            # 노트북 실행
            success, error_msg = self.run_notebook(self.training_notebook)
            step_results['success'] = success
            
            if not success:
                step_results['errors'].append(error_msg)
                return step_results
            
            # 출력 파일 확인
            model_file = self.models_dir / "trained_tft_model.pth"
            if self.check_file_exists(model_file, "학습된 모델 파일"):
                step_results['outputs']['model_file'] = str(model_file)
            else:
                step_results['errors'].append("학습된 모델 파일이 생성되지 않음")
                step_results['success'] = False
            
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def test_step2_extraction(self) -> Dict:
        """2단계: 보정치 추출 테스트"""
        print(f"\n{'='*60}")
        print("2단계: 보정치 추출 테스트")
        print(f"{'='*60}")
        
        step_results = {
            'step': 'extraction',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': []
        }
        
        try:
            # 1단계 출력 확인
            model_file = self.models_dir / "trained_tft_model.pth"
            if not model_file.exists():
                step_results['errors'].append("1단계 모델 파일이 없음")
                step_results['success'] = False
                return step_results
            
            # 노트북 실행
            success, error_msg = self.run_notebook(self.extraction_notebook)
            step_results['success'] = success
            
            if not success:
                step_results['errors'].append(error_msg)
                return step_results
            
            # 출력 디렉토리 확인
            if self.check_directory_not_empty(self.cache_dir, "보정치 캐시 디렉토리"):
                step_results['outputs']['cache_dir'] = str(self.cache_dir)
                
                # 하위 디렉토리 확인
                subdirs = ['attention_patterns', 'feature_importance', 'calibration_weights', 'appliance_patterns']
                for subdir in subdirs:
                    subdir_path = self.cache_dir / subdir
                    if self.check_directory_not_empty(subdir_path, f"{subdir} 디렉토리"):
                        step_results['outputs'][f'{subdir}_dir'] = str(subdir_path)
                    else:
                        step_results['errors'].append(f"{subdir} 디렉토리가 비어있음")
            else:
                step_results['errors'].append("보정치 캐시 디렉토리가 생성되지 않음")
                step_results['success'] = False
            
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def test_step3_validation(self) -> Dict:
        """3단계: 보정치 검증 테스트"""
        print(f"\n{'='*60}")
        print("3단계: 보정치 검증 테스트")
        print(f"{'='*60}")
        
        step_results = {
            'step': 'validation',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': []
        }
        
        try:
            # 이전 단계 출력 확인
            model_file = self.models_dir / "trained_tft_model.pth"
            if not model_file.exists():
                step_results['errors'].append("1단계 모델 파일이 없음")
                step_results['success'] = False
                return step_results
            
            if not self.cache_dir.exists() or not any(self.cache_dir.iterdir()):
                step_results['errors'].append("2단계 보정치 캐시가 없음")
                step_results['success'] = False
                return step_results
            
            # 노트북 실행
            success, error_msg = self.run_notebook(self.validation_notebook)
            step_results['success'] = success
            
            if not success:
                step_results['errors'].append(error_msg)
                return step_results
            
            # 검증 결과 확인 (실제로는 더 구체적인 검증 필요)
            step_results['outputs']['validation_completed'] = True
            
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def run_full_pipeline(self) -> Dict:
        """전체 파이프라인 실행"""
        print(f"\n{'='*80}")
        print("전체 파이프라인 테스트 시작")
        print(f"{'='*80}")
        
        pipeline_results = {
            'start_time': self.start_time.isoformat(),
            'steps': {},
            'overall_success': False,
            'total_duration': 0
        }
        
        # 1단계: 모델 학습
        step1_results = self.test_step1_training()
        pipeline_results['steps']['step1'] = step1_results
        
        if not step1_results['success']:
            print("\n❌ 1단계 실패로 인해 파이프라인 중단")
            pipeline_results['overall_success'] = False
            pipeline_results['end_time'] = datetime.now().isoformat()
            return pipeline_results
        
        # 2단계: 보정치 추출
        step2_results = self.test_step2_extraction()
        pipeline_results['steps']['step2'] = step2_results
        
        if not step2_results['success']:
            print("\n❌ 2단계 실패로 인해 파이프라인 중단")
            pipeline_results['overall_success'] = False
            pipeline_results['end_time'] = datetime.now().isoformat()
            return pipeline_results
        
        # 3단계: 보정치 검증
        step3_results = self.test_step3_validation()
        pipeline_results['steps']['step3'] = step3_results
        
        if not step3_results['success']:
            print("\n❌ 3단계 실패로 인해 파이프라인 중단")
            pipeline_results['overall_success'] = False
        else:
            print("\n✅ 전체 파이프라인 성공!")
            pipeline_results['overall_success'] = True
        
        pipeline_results['end_time'] = datetime.now().isoformat()
        pipeline_results['total_duration'] = (datetime.now() - self.start_time).total_seconds()
        
        return pipeline_results
    
    def generate_report(self, results: Dict) -> str:
        """테스트 리포트 생성"""
        report_path = self.reports_dir / f"pipeline_test_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        with open(report_path, 'w', encoding='utf-8') as f:
            json.dump(results, f, ensure_ascii=False, indent=2)
        
        print(f"\n📊 테스트 리포트 생성: {report_path}")
        
        # 요약 리포트 출력
        print(f"\n{'='*80}")
        print("파이프라인 테스트 결과 요약")
        print(f"{'='*80}")
        
        print(f"전체 성공 여부: {'✅ 성공' if results['overall_success'] else '❌ 실패'}")
        print(f"총 소요 시간: {results['total_duration']:.2f}초")
        
        for step_name, step_results in results['steps'].items():
            status = "✅ 성공" if step_results['success'] else "❌ 실패"
            print(f"{step_name}: {status}")
            
            if step_results['errors']:
                print(f"  에러: {', '.join(step_results['errors'])}")
        
        return str(report_path)

def main():
    """메인 함수"""
    print("통합 파이프라인 테스트 시작")
    
    # 파이프라인 테스터 초기화
    tester = PipelineTester()
    
    # 전체 파이프라인 실행
    results = tester.run_full_pipeline()
    
    # 리포트 생성
    report_path = tester.generate_report(results)
    
    print(f"\n테스트 완료! 리포트: {report_path}")
    
    return results['overall_success']

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
