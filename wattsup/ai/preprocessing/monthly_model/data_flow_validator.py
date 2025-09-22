#!/usr/bin/env python3
"""
데이터 흐름 검증 스크립트
- 각 단계별 출력 데이터가 다음 단계 입력으로 정상 전달되는지 확인
- 파일 경로, 데이터 형식, 메모리 사용량 등 검증
"""

import os
import sys
import json
import pickle
import torch
import numpy as np
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Tuple, Optional, Any

class DataFlowValidator:
    """데이터 흐름 검증 클래스"""
    
    def __init__(self, base_dir: str = "."):
        self.base_dir = Path(base_dir)
        self.models_dir = self.base_dir / "models"
        self.cache_dir = self.base_dir / "calibration_cache"
        self.validation_results = {}
    
    def validate_model_file(self, model_path: Path) -> Dict:
        """모델 파일 검증"""
        print(f"모델 파일 검증: {model_path}")
        
        validation = {
            'file_exists': False,
            'file_size': 0,
            'model_params': None,
            'state_dict_keys': None,
            'device_compatibility': False,
            'errors': []
        }
        
        try:
            # 파일 존재 여부
            if not model_path.exists():
                validation['errors'].append("모델 파일이 존재하지 않음")
                return validation
            
            validation['file_exists'] = True
            validation['file_size'] = model_path.stat().st_size
            
            # 모델 로딩 테스트
            device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
            checkpoint = torch.load(model_path, map_location=device)
            
            # 체크포인트 구조 검증
            required_keys = ['model_state_dict', 'model_params']
            for key in required_keys:
                if key not in checkpoint:
                    validation['errors'].append(f"체크포인트에 {key} 키가 없음")
            
            if not validation['errors']:
                validation['model_params'] = checkpoint['model_params']
                validation['state_dict_keys'] = list(checkpoint['model_state_dict'].keys())
                validation['device_compatibility'] = True
                
                print(f"  ✅ 모델 파일 검증 성공")
                print(f"  - 파일 크기: {validation['file_size'] / (1024*1024):.2f} MB")
                print(f"  - 모델 파라미터 수: {len(validation['state_dict_keys'])}")
            else:
                print(f"  ❌ 모델 파일 검증 실패: {validation['errors']}")
        
        except Exception as e:
            validation['errors'].append(f"모델 로딩 중 예외 발생: {str(e)}")
            print(f"  ❌ 모델 파일 검증 실패: {str(e)}")
        
        return validation
    
    def validate_calibration_cache(self, cache_dir: Path) -> Dict:
        """보정치 캐시 검증"""
        print(f"보정치 캐시 검증: {cache_dir}")
        
        validation = {
            'cache_exists': False,
            'subdirs': {},
            'household_count': 0,
            'data_consistency': False,
            'errors': []
        }
        
        try:
            # 캐시 디렉토리 존재 여부
            if not cache_dir.exists():
                validation['errors'].append("캐시 디렉토리가 존재하지 않음")
                return validation
            
            validation['cache_exists'] = True
            
            # 하위 디렉토리 검증
            required_subdirs = ['attention_patterns', 'feature_importance', 'calibration_weights', 'appliance_patterns']
            
            for subdir in required_subdirs:
                subdir_path = cache_dir / subdir
                subdir_validation = {
                    'exists': subdir_path.exists(),
                    'file_count': 0,
                    'files': []
                }
                
                if subdir_path.exists():
                    files = list(subdir_path.glob("*.json"))
                    subdir_validation['file_count'] = len(files)
                    subdir_validation['files'] = [f.name for f in files]
                else:
                    validation['errors'].append(f"{subdir} 디렉토리가 존재하지 않음")
                
                validation['subdirs'][subdir] = subdir_validation
            
            # 가구별 데이터 일관성 검증
            household_ids = set()
            
            # attention_patterns에서 가구 ID 추출
            attention_dir = cache_dir / "attention_patterns"
            if attention_dir.exists():
                for file_path in attention_dir.glob("household_*.json"):
                    household_id = file_path.stem.replace("household_", "")
                    household_ids.add(household_id)
            
            validation['household_count'] = len(household_ids)
            
            # 각 가구별 데이터 일관성 확인
            for household_id in household_ids:
                household_validation = self._validate_household_data(cache_dir, household_id)
                if not household_validation['consistent']:
                    validation['errors'].extend(household_validation['errors'])
            
            if not validation['errors']:
                validation['data_consistency'] = True
                print(f"  ✅ 보정치 캐시 검증 성공")
                print(f"  - 가구 수: {validation['household_count']}")
                for subdir, info in validation['subdirs'].items():
                    print(f"  - {subdir}: {info['file_count']}개 파일")
            else:
                print(f"  ❌ 보정치 캐시 검증 실패: {validation['errors']}")
        
        except Exception as e:
            validation['errors'].append(f"캐시 검증 중 예외 발생: {str(e)}")
            print(f"  ❌ 보정치 캐시 검증 실패: {str(e)}")
        
        return validation
    
    def _validate_household_data(self, cache_dir: Path, household_id: str) -> Dict:
        """가구별 데이터 일관성 검증"""
        validation = {
            'consistent': True,
            'errors': []
        }
        
        try:
            # 각 디렉토리에서 해당 가구 파일 존재 여부 확인
            required_files = {
                'attention_patterns': f"household_{household_id}.json",
                'feature_importance': f"household_{household_id}.json",
                'calibration_weights': f"household_{household_id}.json",
                'appliance_patterns': f"household_{household_id}.json"
            }
            
            for subdir, filename in required_files.items():
                file_path = cache_dir / subdir / filename
                if not file_path.exists():
                    validation['errors'].append(f"가구 {household_id}의 {subdir} 파일이 없음")
                    validation['consistent'] = False
                else:
                    # JSON 파일 유효성 검증
                    try:
                        with open(file_path, 'r', encoding='utf-8') as f:
                            data = json.load(f)
                        
                        # 데이터 구조 검증
                        if not isinstance(data, dict):
                            validation['errors'].append(f"가구 {household_id}의 {subdir} 데이터가 딕셔너리가 아님")
                            validation['consistent'] = False
                    
                    except json.JSONDecodeError as e:
                        validation['errors'].append(f"가구 {household_id}의 {subdir} JSON 파싱 오류: {str(e)}")
                        validation['consistent'] = False
                    except Exception as e:
                        validation['errors'].append(f"가구 {household_id}의 {subdir} 파일 읽기 오류: {str(e)}")
                        validation['consistent'] = False
        
        except Exception as e:
            validation['errors'].append(f"가구 {household_id} 데이터 검증 중 예외 발생: {str(e)}")
            validation['consistent'] = False
        
        return validation
    
    def validate_data_consistency(self) -> Dict:
        """전체 데이터 일관성 검증"""
        print(f"\n{'='*60}")
        print("데이터 일관성 검증")
        print(f"{'='*60}")
        
        consistency_results = {
            'model_validation': None,
            'cache_validation': None,
            'overall_consistent': False,
            'errors': []
        }
        
        try:
            # 1단계 출력 검증
            model_file = self.models_dir / "trained_tft_model.pth"
            consistency_results['model_validation'] = self.validate_model_file(model_file)
            
            # 2단계 출력 검증
            consistency_results['cache_validation'] = self.validate_calibration_cache(self.cache_dir)
            
            # 전체 일관성 판단
            model_ok = consistency_results['model_validation']['file_exists'] and not consistency_results['model_validation']['errors']
            cache_ok = consistency_results['cache_validation']['cache_exists'] and not consistency_results['cache_validation']['errors']
            
            consistency_results['overall_consistent'] = model_ok and cache_ok
            
            if consistency_results['overall_consistent']:
                print("\n✅ 데이터 일관성 검증 성공")
            else:
                print("\n❌ 데이터 일관성 검증 실패")
                all_errors = []
                if consistency_results['model_validation']['errors']:
                    all_errors.extend(consistency_results['model_validation']['errors'])
                if consistency_results['cache_validation']['errors']:
                    all_errors.extend(consistency_results['cache_validation']['errors'])
                consistency_results['errors'] = all_errors
        
        except Exception as e:
            consistency_results['errors'].append(f"데이터 일관성 검증 중 예외 발생: {str(e)}")
            print(f"\n❌ 데이터 일관성 검증 실패: {str(e)}")
        
        return consistency_results
    
    def generate_validation_report(self, results: Dict) -> str:
        """검증 리포트 생성"""
        report_path = self.base_dir / "reports" / f"data_flow_validation_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        # 리포트 디렉토리 생성
        report_path.parent.mkdir(exist_ok=True)
        
        with open(report_path, 'w', encoding='utf-8') as f:
            json.dump(results, f, ensure_ascii=False, indent=2)
        
        print(f"\n📊 데이터 흐름 검증 리포트 생성: {report_path}")
        
        # 요약 리포트 출력
        print(f"\n{'='*80}")
        print("데이터 흐름 검증 결과 요약")
        print(f"{'='*80}")
        
        print(f"전체 일관성: {'✅ 성공' if results['overall_consistent'] else '❌ 실패'}")
        
        if results['model_validation']:
            model_status = "✅ 성공" if results['model_validation']['file_exists'] and not results['model_validation']['errors'] else "❌ 실패"
            print(f"모델 파일: {model_status}")
            if results['model_validation']['errors']:
                print(f"  에러: {', '.join(results['model_validation']['errors'])}")
        
        if results['cache_validation']:
            cache_status = "✅ 성공" if results['cache_validation']['cache_exists'] and not results['cache_validation']['errors'] else "❌ 실패"
            print(f"보정치 캐시: {cache_status}")
            if results['cache_validation']['errors']:
                print(f"  에러: {', '.join(results['cache_validation']['errors'])}")
        
        return str(report_path)

def main():
    """메인 함수"""
    print("데이터 흐름 검증 시작")
    
    # 검증자 초기화
    validator = DataFlowValidator()
    
    # 데이터 일관성 검증
    results = validator.validate_data_consistency()
    
    # 리포트 생성
    report_path = validator.generate_validation_report(results)
    
    print(f"\n검증 완료! 리포트: {report_path}")
    
    return results['overall_consistent']

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
