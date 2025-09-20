#!/usr/bin/env python3
"""
전체 파이프라인 실행 스크립트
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

# 현재 디렉토리를 Python 경로에 추가
current_dir = Path(__file__).parent
sys.path.append(str(current_dir))

from integrated_pipeline_test import PipelineTester
from data_flow_validator import DataFlowValidator
from error_handler import ErrorHandler

class FullPipelineRunner:
    """전체 파이프라인 실행 클래스"""
    
    def __init__(self, base_dir: str = "."):
        self.base_dir = Path(base_dir)
        self.start_time = datetime.now()
        
        # 컴포넌트 초기화
        self.tester = PipelineTester(base_dir)
        self.validator = DataFlowValidator(base_dir)
        self.error_handler = ErrorHandler(base_dir)
        
        # 결과 저장
        self.results = {
            'start_time': self.start_time.isoformat(),
            'steps': {},
            'overall_success': False,
            'total_duration': 0,
            'errors': [],
            'warnings': []
        }
    
    def run_step1_training(self) -> Dict:
        """1단계: 모델 학습 실행"""
        print(f"\n{'='*80}")
        print("1단계: 모델 학습 실행")
        print(f"{'='*80}")
        
        step_results = {
            'step': 'training',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': [],
            'warnings': []
        }
        
        try:
            # 백업 생성
            backup_path = self.error_handler.create_backup("training")
            if backup_path:
                step_results['backup_path'] = backup_path
            
            # 노트북 실행
            success, error_msg = self.tester.run_notebook(
                self.tester.training_notebook, 
                timeout=3600  # 1시간 타임아웃
            )
            
            if success:
                step_results['success'] = True
                step_results['outputs']['notebook_executed'] = True
                
                # 모델 파일 확인
                model_file = self.tester.models_dir / "trained_tft_model.pth"
                if model_file.exists():
                    step_results['outputs']['model_file'] = str(model_file)
                    step_results['outputs']['model_size'] = model_file.stat().st_size
                    print(f"✅ 모델 학습 완료: {model_file}")
                else:
                    step_results['errors'].append("모델 파일이 생성되지 않음")
                    step_results['success'] = False
            else:
                step_results['errors'].append(error_msg)
                step_results['success'] = False
                
                # 에러 처리
                error_info = self.error_handler.handle_training_error(
                    Exception(error_msg), 
                    {'step': 'training', 'notebook': str(self.tester.training_notebook)}
                )
                step_results['error_handling'] = error_info
        
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
            
            # 에러 처리
            error_info = self.error_handler.handle_training_error(e, {'step': 'training'})
            step_results['error_handling'] = error_info
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def run_step2_extraction(self) -> Dict:
        """2단계: 보정치 추출 실행"""
        print(f"\n{'='*80}")
        print("2단계: 보정치 추출 실행")
        print(f"{'='*80}")
        
        step_results = {
            'step': 'extraction',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': [],
            'warnings': []
        }
        
        try:
            # 1단계 출력 확인
            model_file = self.tester.models_dir / "trained_tft_model.pth"
            if not model_file.exists():
                step_results['errors'].append("1단계 모델 파일이 없음")
                step_results['success'] = False
                return step_results
            
            # 백업 생성
            backup_path = self.error_handler.create_backup("extraction")
            if backup_path:
                step_results['backup_path'] = backup_path
            
            # 노트북 실행
            success, error_msg = self.tester.run_notebook(
                self.tester.extraction_notebook,
                timeout=1800  # 30분 타임아웃
            )
            
            if success:
                step_results['success'] = True
                step_results['outputs']['notebook_executed'] = True
                
                # 보정치 캐시 확인
                cache_validation = self.validator.validate_calibration_cache(self.tester.cache_dir)
                if cache_validation['cache_exists'] and not cache_validation['errors']:
                    step_results['outputs']['cache_dir'] = str(self.tester.cache_dir)
                    step_results['outputs']['household_count'] = cache_validation['household_count']
                    print(f"✅ 보정치 추출 완료: {cache_validation['household_count']}개 가구")
                else:
                    step_results['errors'].extend(cache_validation['errors'])
                    step_results['success'] = False
            else:
                step_results['errors'].append(error_msg)
                step_results['success'] = False
                
                # 에러 처리
                error_info = self.error_handler.handle_extraction_error(
                    Exception(error_msg),
                    {'step': 'extraction', 'notebook': str(self.tester.extraction_notebook)}
                )
                step_results['error_handling'] = error_info
        
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
            
            # 에러 처리
            error_info = self.error_handler.handle_extraction_error(e, {'step': 'extraction'})
            step_results['error_handling'] = error_info
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def run_step3_validation(self) -> Dict:
        """3단계: 보정치 검증 실행"""
        print(f"\n{'='*80}")
        print("3단계: 보정치 검증 실행")
        print(f"{'='*80}")
        
        step_results = {
            'step': 'validation',
            'start_time': datetime.now().isoformat(),
            'success': False,
            'outputs': {},
            'errors': [],
            'warnings': []
        }
        
        try:
            # 이전 단계 출력 확인
            model_file = self.tester.models_dir / "trained_tft_model.pth"
            if not model_file.exists():
                step_results['errors'].append("1단계 모델 파일이 없음")
                step_results['success'] = False
                return step_results
            
            if not self.tester.cache_dir.exists() or not any(self.tester.cache_dir.iterdir()):
                step_results['errors'].append("2단계 보정치 캐시가 없음")
                step_results['success'] = False
                return step_results
            
            # 백업 생성
            backup_path = self.error_handler.create_backup("validation")
            if backup_path:
                step_results['backup_path'] = backup_path
            
            # 노트북 실행
            success, error_msg = self.tester.run_notebook(
                self.tester.validation_notebook,
                timeout=1800  # 30분 타임아웃
            )
            
            if success:
                step_results['success'] = True
                step_results['outputs']['notebook_executed'] = True
                
                # 검증 결과 확인
                reports_dir = self.tester.reports_dir
                if reports_dir.exists():
                    validation_reports = list(reports_dir.glob("validation_*.json"))
                    if validation_reports:
                        step_results['outputs']['validation_reports'] = [str(f) for f in validation_reports]
                        print(f"✅ 보정치 검증 완료: {len(validation_reports)}개 리포트")
                    else:
                        step_results['warnings'].append("검증 리포트가 생성되지 않음")
                else:
                    step_results['warnings'].append("검증 리포트 디렉토리가 없음")
            else:
                step_results['errors'].append(error_msg)
                step_results['success'] = False
                
                # 에러 처리
                error_info = self.error_handler.handle_validation_error(
                    Exception(error_msg),
                    {'step': 'validation', 'notebook': str(self.tester.validation_notebook)}
                )
                step_results['error_handling'] = error_info
        
        except Exception as e:
            step_results['errors'].append(f"예외 발생: {str(e)}")
            step_results['success'] = False
            
            # 에러 처리
            error_info = self.error_handler.handle_validation_error(e, {'step': 'validation'})
            step_results['error_handling'] = error_info
        
        step_results['end_time'] = datetime.now().isoformat()
        return step_results
    
    def run_full_pipeline(self) -> Dict:
        """전체 파이프라인 실행"""
        print(f"\n{'='*100}")
        print("전체 파이프라인 실행 시작")
        print(f"{'='*100}")
        
        # 1단계: 모델 학습
        step1_results = self.run_step1_training()
        self.results['steps']['step1'] = step1_results
        
        if not step1_results['success']:
            print("\n❌ 1단계 실패로 인해 파이프라인 중단")
            self.results['overall_success'] = False
            self.results['end_time'] = datetime.now().isoformat()
            self.results['total_duration'] = (datetime.now() - self.start_time).total_seconds()
            return self.results
        
        # 2단계: 보정치 추출
        step2_results = self.run_step2_extraction()
        self.results['steps']['step2'] = step2_results
        
        if not step2_results['success']:
            print("\n❌ 2단계 실패로 인해 파이프라인 중단")
            self.results['overall_success'] = False
            self.results['end_time'] = datetime.now().isoformat()
            self.results['total_duration'] = (datetime.now() - self.start_time).total_seconds()
            return self.results
        
        # 3단계: 보정치 검증
        step3_results = self.run_step3_validation()
        self.results['steps']['step3'] = step3_results
        
        if not step3_results['success']:
            print("\n❌ 3단계 실패로 인해 파이프라인 중단")
            self.results['overall_success'] = False
        else:
            print("\n✅ 전체 파이프라인 성공!")
            self.results['overall_success'] = True
        
        # 데이터 흐름 검증
        print(f"\n{'='*80}")
        print("데이터 흐름 검증")
        print(f"{'='*80}")
        
        data_consistency = self.validator.validate_data_consistency()
        self.results['data_consistency'] = data_consistency
        
        if not data_consistency['overall_consistent']:
            print("❌ 데이터 일관성 검증 실패")
            self.results['warnings'].append("데이터 일관성 검증 실패")
        else:
            print("✅ 데이터 일관성 검증 성공")
        
        self.results['end_time'] = datetime.now().isoformat()
        self.results['total_duration'] = (datetime.now() - self.start_time).total_seconds()
        
        return self.results
    
    def generate_final_report(self) -> str:
        """최종 리포트 생성"""
        report_path = self.tester.reports_dir / f"full_pipeline_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        with open(report_path, 'w', encoding='utf-8') as f:
            json.dump(self.results, f, ensure_ascii=False, indent=2)
        
        print(f"\n📊 최종 리포트 생성: {report_path}")
        
        # 요약 리포트 출력
        print(f"\n{'='*100}")
        print("전체 파이프라인 실행 결과 요약")
        print(f"{'='*100}")
        
        print(f"전체 성공 여부: {'✅ 성공' if self.results['overall_success'] else '❌ 실패'}")
        print(f"총 소요 시간: {self.results['total_duration']:.2f}초")
        
        for step_name, step_results in self.results['steps'].items():
            status = "✅ 성공" if step_results['success'] else "❌ 실패"
            print(f"{step_name}: {status}")
            
            if step_results['errors']:
                print(f"  에러: {', '.join(step_results['errors'])}")
            
            if step_results['warnings']:
                print(f"  경고: {', '.join(step_results['warnings'])}")
        
        if 'data_consistency' in self.results:
            consistency_status = "✅ 성공" if self.results['data_consistency']['overall_consistent'] else "❌ 실패"
            print(f"데이터 일관성: {consistency_status}")
        
        return str(report_path)

def main():
    """메인 함수"""
    print("전체 파이프라인 실행 시작")
    
    # 파이프라인 실행자 초기화
    runner = FullPipelineRunner()
    
    # 전체 파이프라인 실행
    results = runner.run_full_pipeline()
    
    # 최종 리포트 생성
    report_path = runner.generate_final_report()
    
    print(f"\n파이프라인 실행 완료! 리포트: {report_path}")
    
    return results['overall_success']

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
