import zipfile
import pandas as pd
import os
import glob
from pathlib import Path
import shutil
from datetime import datetime
import logging
import subprocess
import tempfile
import time

# 로깅 설정
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def setup_output_directory(output_path):
    """출력 디렉토리 설정"""
    if not os.path.exists(output_path):
        os.makedirs(output_path)
        logger.info(f"출력 디렉토리 생성: {output_path}")

def process_csv_file_fast(csv_path, output_path, chunk_size=500000):
    """
    최적화된 CSV 파일 처리 - 메모리 효율적이고 빠른 처리
    
    Args:
        csv_path (str): 처리할 CSV 파일 경로
        output_path (str): 처리된 파일을 저장할 경로
        chunk_size (int): 한 번에 처리할 행 수
    
    Returns:
        tuple: (성공여부, 건너뛰기여부) - (True, True)이면 이미 존재해서 건너뛴 것
    """
    try:
        # 이미 처리된 파일이 있는지 확인
        if os.path.exists(output_path):
            logger.info(f"파일이 이미 존재하여 건너뛰기: {os.path.basename(output_path)}")
            return True, True
        
        # 출력 디렉토리 생성
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # 누적 딕셔너리: hour -> (sum, count)
        hour_data = {}
        
        # 청크 단위로 파일 읽기 및 처리
        for chunk in pd.read_csv(csv_path, chunksize=chunk_size, usecols=['date_time', 'active_power']):
            # date_time을 datetime으로 변환하고 시간 단위로 변환
            chunk['date_time'] = pd.to_datetime(chunk['date_time']).dt.floor('h')
            
            # 시간별로 그룹화하여 합계와 개수 계산
            grouped = chunk.groupby('date_time')['active_power'].agg(['sum', 'count'])
            
            # 누적 데이터에 추가
            for hour, (sum_val, count) in grouped.iterrows():
                if hour in hour_data:
                    hour_data[hour] = (hour_data[hour][0] + sum_val, hour_data[hour][1] + count)
                else:
                    hour_data[hour] = (sum_val, count)
        
        if not hour_data:
            return False, False
        
        # 최종 데이터 생성 (평균값 계산)
        result_data = []
        for hour, (sum_val, count) in hour_data.items():
            if count > 0:
                result_data.append({'date_time': hour, 'active_power': sum_val / count})
        
        # DataFrame 생성 및 저장
        result_df = pd.DataFrame(result_data)
        result_df.to_csv(output_path, index=False)
        
        return True, False
        
    except Exception as e:
        logger.error(f"CSV 파일 처리 실패: {csv_path} - {str(e)}")
        return False, False

def get_zip_file_list(zip_path):
    """
    ZIP 파일 내의 CSV 파일 목록을 가져오기 (7-Zip 사용)
    """
    try:
        # 7-Zip을 사용하여 파일 목록 가져오기
        # Windows용 경로들 (주석처리)
        seven_zip_paths = [
            r"C:\Program Files\7-Zip\7z.exe",
            r"C:\Program Files (x86)\7-Zip\7z.exe",
            "7z.exe"
        ]
        
        # macOS용 경로들
        # seven_zip_paths = [
        #     "/usr/local/bin/7z",
        #     "/opt/homebrew/bin/7z",
        #     "7z"
        # ]
        
        seven_zip_cmd = None
        for path in seven_zip_paths:
            if os.path.exists(path) or path == "7z":
                seven_zip_cmd = path
                break
        
        if seven_zip_cmd:
            # 7-Zip으로 파일 목록 가져오기 (빠른 파싱)
            cmd = [seven_zip_cmd, "l", "-ba", "-slt", zip_path]
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if result.returncode == 0:
                csv_files = []
                for line in result.stdout.splitlines():
                    if line.startswith("Path = "):
                        file_path = line.split("Path = ", 1)[1].strip()
                        if file_path.endswith('.csv'):
                            csv_files.append(file_path)
                return csv_files
            else:
                logger.error(f"7-Zip 파일 목록 조회 실패: {result.stderr}")
                return []
        else:
            # 7-Zip이 없으면 표준 zipfile로 시도
            with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                csv_files = [f for f in zip_ref.namelist() if f.endswith('.csv')]
            return csv_files
            
    except Exception as e:
        logger.error(f"ZIP 파일 목록 조회 실패: {str(e)}")
        return []

def extract_and_process_zip_batch(zip_path, output_base_path, batch_size=50, temp_dir=None):
    """
    최적화된 ZIP 파일 배치 처리
    """
    if temp_dir is None:
        temp_dir = os.path.join(tempfile.gettempdir(), f"ts_extract_{os.getpid()}")
    
    try:
        logger.info(f"ZIP 파일 처리 시작: {zip_path}")
        
        # ZIP 파일 내 CSV 파일 목록 가져오기
        csv_file_list = get_zip_file_list(zip_path)
        logger.info(f"CSV 파일 수: {len(csv_file_list)}")
        
        if not csv_file_list:
            return 0, 0, 1
        
        processed_count = 0
        skipped_count = 0
        error_count = 0
        
        # 배치 단위로 처리
        for i in range(0, len(csv_file_list), batch_size):
            batch_files = csv_file_list[i:i + batch_size]
            batch_num = (i // batch_size) + 1
            total_batches = (len(csv_file_list) + batch_size - 1) // batch_size
            
            logger.info(f"배치 {batch_num}/{total_batches} ({len(batch_files)}개 파일)")
            
            # 임시 디렉토리 정리 및 생성
            if os.path.exists(temp_dir):
                shutil.rmtree(temp_dir, ignore_errors=True)
            os.makedirs(temp_dir, exist_ok=True)
            
            try:
                # 7-Zip을 사용하여 선택적 압축 해제
                # Windows용 경로들 (주석처리)
                seven_zip_paths = [
                    r"C:\Program Files\7-Zip\7z.exe",
                    r"C:\Program Files (x86)\7-Zip\7z.exe",
                    "7z.exe"
                ]
                
                # macOS용 경로들
                # seven_zip_paths = [
                #     "/usr/local/bin/7z",
                #     "/opt/homebrew/bin/7z",
                #     "7z"
                # ]
                
                seven_zip_cmd = None
                for path in seven_zip_paths:
                    if os.path.exists(path) or path == "7z":
                        seven_zip_cmd = path
                        break
                
                if seven_zip_cmd:
                    # 배치 파일들을 선택적으로 압축 해제
                    for csv_file in batch_files:
                        cmd = [seven_zip_cmd, "x", zip_path, csv_file, f"-o{temp_dir}", "-y"]
                        result = subprocess.run(cmd, capture_output=True, text=True)
                        
                        if result.returncode != 0:
                            logger.warning(f"압축 해제 실패: {csv_file}")
                            error_count += 1
                            continue
                else:
                    # 7-Zip이 없으면 표준 zipfile로 시도
                    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                        for csv_file in batch_files:
                            try:
                                zip_ref.extract(csv_file, temp_dir)
                            except Exception as e:
                                logger.warning(f"압축 해제 실패: {csv_file}")
                                error_count += 1
                                continue
                
                # 압축 해제된 파일들 처리
                for csv_file in batch_files:
                    extracted_file = os.path.join(temp_dir, csv_file)
                    if os.path.exists(extracted_file):
                        output_path = os.path.join(output_base_path, csv_file)
                        success, skipped = process_csv_file_fast(extracted_file, output_path)
                        if success and skipped:
                            skipped_count += 1
                        elif success:
                            processed_count += 1
                        else:
                            error_count += 1
                    else:
                        error_count += 1
                
                logger.info(f"배치 {batch_num} 완료 - 새로처리: {processed_count}, 건너뛴: {skipped_count}, 실패: {error_count}")
                
            finally:
                # 임시 디렉토리 정리
                shutil.rmtree(temp_dir, ignore_errors=True)
        
        logger.info(f"처리 완료 - 새로처리: {processed_count}, 건너뛴: {skipped_count}, 실패: {error_count}")
        return processed_count, skipped_count, error_count
        
    except Exception as e:
        logger.error(f"ZIP 파일 처리 오류: {str(e)}")
        shutil.rmtree(temp_dir, ignore_errors=True)
        return 0, 0, 1

def process_ts_data_streaming(ts_zip_path, output_path, batch_size=50):
    """
    최적화된 TS 데이터 처리 메인 함수
    """
    logger.info("TS 데이터 처리 시작")
    logger.info(f"ZIP 파일: {ts_zip_path}")
    logger.info(f"출력 경로: {output_path}")
    logger.info(f"배치 크기: {batch_size}개 파일")
    
    # 출력 디렉토리 설정
    setup_output_directory(output_path)
    
    # ZIP 파일 존재 확인
    if not os.path.exists(ts_zip_path):
        logger.error(f"ZIP 파일을 찾을 수 없습니다: {ts_zip_path}")
        return
    
    # ZIP 파일 배치 처리
    processed_count, skipped_count, error_count = extract_and_process_zip_batch(ts_zip_path, output_path, batch_size)
    
    logger.info("TS 데이터 처리 완료")
    logger.info(f"총 결과 - 새로처리: {processed_count}개, 건너뛴: {skipped_count}개, 실패: {error_count}개")

def process_validation_set(validation_zip_path, output_path, batch_size=50):
    """
    Validation set ZIP 파일을 처리하는 함수
    
    Args:
        validation_zip_path (str): Validation set ZIP 파일 경로
        output_path (str): 처리된 파일을 저장할 경로
        batch_size (int): 한 번에 처리할 파일 수
    """
    logger.info("Validation set 처리 시작")
    logger.info(f"Validation ZIP 파일: {validation_zip_path}")
    logger.info(f"출력 경로: {output_path}")
    
    # 출력 디렉토리 설정
    setup_output_directory(output_path)
    
    # Validation ZIP 파일 존재 확인
    if not os.path.exists(validation_zip_path):
        logger.error(f"Validation ZIP 파일을 찾을 수 없습니다: {validation_zip_path}")
        return
    
    # 파일 크기 확인
    try:
        file_size = os.path.getsize(validation_zip_path) / (1024 * 1024)  # MB 단위
        logger.info(f"ZIP 파일 크기: {file_size:.1f} MB")
    except Exception as e:
        logger.warning(f"파일 크기 확인 실패: {str(e)}")
    
    try:
        # ZIP 파일 처리
        processed_count, skipped_count, error_count = extract_and_process_zip_batch(
            validation_zip_path, output_path, batch_size
        )
        
        logger.info("Validation set 처리 완료")
        logger.info(f"전체 결과 - 새로처리: {processed_count}개, 건너뛴: {skipped_count}개, 실패: {error_count}개")
        
        # 처리 결과 요약
        if error_count == 0:
            logger.info("✅ 모든 파일이 성공적으로 처리되었습니다!")
        elif error_count < 100:  # 임계값 조정
            logger.warning(f"⚠️ 일부 파일 처리에 실패했습니다. ({error_count}개 실패)")
        else:
            logger.error(f"❌ 많은 파일 처리에 실패했습니다. ({error_count}개 실패)")
            
    except Exception as e:
        logger.error(f"Validation set 처리 실패: {str(e)}")

def main():
    """메인 실행 함수"""
    # ===== TRAINSET 처리 (주석처리) =====
    # # 경로 설정
    # # Windows용 경로 (주석처리)
    # ts_zip_path = r"D:\129.전기 인프라 지능화를 위한 가전기기 전력 사용량 데이터\3.개방데이터\1.데이터\Validation\01.원천데이터\VS.zip"
    # output_path = r"C:\Users\SSAFY\Desktop\val_time_series_processed"
    # # Windows desktop 경로
    # # output_path = r"C:\Users\user\Desktop\time_series_processed"
    
    # # macOS용 경로
    # # ts_zip_path = "/Volumes/00sy0h/129.전기 인프라 지능화를 위한 가전기기 전력 사용량 데이터/3.개방데이터/1.데이터/Training/01.원천데이터/TS.zip"
    # # output_path = os.path.expanduser("~/Desktop/time_series_processed")
    
    # # 배치 크기 설정 (한 번에 처리할 파일 수)
    # batch_size = 50  # 최적화된 배치 크기
    
    # # TS 데이터 스트리밍 처리 실행
    # process_ts_data_streaming(ts_zip_path, output_path, batch_size)
    
    # ===== VALIDATION SET 처리 =====
    # Validation set 경로 설정
    validation_base_path = r"D:\129.전기 인프라 지능화를 위한 가전기기 전력 사용량 데이터\3.개방데이터\1.데이터\Validation\01.원천데이터\VS.zip"
    output_path = r"C:\Users\SSAFY\Desktop\val_time_series_processed"
    
    # 배치 크기 설정 (메모리 효율성을 위해 작게 설정)
    batch_size = 30  # Validation set은 용량이 크므로 배치 크기를 줄임
    
    # Validation set ZIP 파일들 처리
    process_validation_set(validation_base_path, output_path, batch_size)

if __name__ == "__main__":
    main()