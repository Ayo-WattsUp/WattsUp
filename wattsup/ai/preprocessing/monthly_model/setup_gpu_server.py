#!/usr/bin/env python3
"""
GPU 서버 설정 및 데이터 구조 확인 스크립트
"""

import os
import sys
import torch

# GPU device 4 설정 (공용 서버용)
os.environ['CUDA_VISIBLE_DEVICES'] = '4'

def check_gpu_availability():
    """GPU 사용 가능 여부 확인"""
    print("=" * 50)
    print("GPU 서버 환경 확인")
    print("=" * 50)
    
    # CUDA 사용 가능 여부
    if torch.cuda.is_available():
        print(f"✅ CUDA 사용 가능")
        print(f"   설정된 GPU: device 4 (CUDA_VISIBLE_DEVICES=4)")
        print(f"   사용 가능한 GPU 개수: {torch.cuda.device_count()}")
        print(f"   현재 GPU: {torch.cuda.get_device_name(0)}")
        print(f"   GPU 메모리: {torch.cuda.get_device_properties(0).total_memory / 1024**3:.1f} GB")
    else:
        print("❌ CUDA 사용 불가능 - CPU로 실행됩니다")
    
    print()

def check_data_structure():
    """데이터 구조 확인"""
    print("=" * 50)
    print("데이터 구조 확인")
    print("=" * 50)
    
    # 현재 디렉토리
    current_dir = os.path.dirname(os.path.abspath(__file__))
    print(f"현재 디렉토리: {current_dir}")
    
    # 데이터 폴더 확인
    data_paths = {
        "TL": "./data/TL",
        "time_series_processed": "./data/time_series_processed"
    }
    
    for name, path in data_paths.items():
        if os.path.exists(path):
            print(f"✅ {name}: {path}")
            # 하위 폴더 개수 확인
            if os.path.isdir(path):
                subdirs = [d for d in os.listdir(path) if os.path.isdir(os.path.join(path, d))]
                print(f"   하위 폴더 수: {len(subdirs)}")
        else:
            print(f"❌ {name}: {path} (폴더가 없습니다)")
    
    print()

def create_data_directories():
    """데이터 디렉토리 생성"""
    print("=" * 50)
    print("데이터 디렉토리 생성")
    print("=" * 50)
    
    data_dirs = ["./data", "./data/TL", "./data/time_series_processed"]
    
    for dir_path in data_dirs:
        if not os.path.exists(dir_path):
            os.makedirs(dir_path)
            print(f"✅ 생성됨: {dir_path}")
        else:
            print(f"📁 이미 존재: {dir_path}")
    
    print()

def check_requirements():
    """필요한 패키지 확인"""
    print("=" * 50)
    print("필요한 패키지 확인")
    print("=" * 50)
    
    required_packages = [
        "torch",
        "pandas", 
        "numpy",
        "scikit-learn",
        "pickle"
    ]
    
    for package in required_packages:
        try:
            __import__(package)
            print(f"✅ {package}")
        except ImportError:
            print(f"❌ {package} (설치 필요)")
    
    print()

def main():
    """메인 함수"""
    print("🚀 GPU 서버 설정 확인 시작")
    print()
    
    # 1. GPU 확인
    check_gpu_availability()
    
    # 2. 데이터 구조 확인
    check_data_structure()
    
    # 3. 데이터 디렉토리 생성
    create_data_directories()
    
    # 4. 패키지 확인
    check_requirements()
    
    print("=" * 50)
    print("설정 완료!")
    print("=" * 50)
    print()
    print("다음 단계:")
    print("1. 데이터를 ./data/ 폴더에 업로드")
    print("2. python multi_channel_main.py --mode full 실행")
    print()

if __name__ == "__main__":
    main()
