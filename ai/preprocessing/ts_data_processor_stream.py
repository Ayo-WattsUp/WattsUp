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

def process_csv_file_streaming(csv_path, output_path, chunk_size=100000):
    """
    대용량 CSV 파일을 청크 단위로 처리하여 메모리 효율성 향상
    
    Args:
        csv_path (str): 처리할 CSV 파일 경로
        output_path (str): 처리된 파일을 저장할 경로
        chunk_size (int): 한 번에 처리할 행 수
    """
    try:
        logger.info(f"CSV 파일 스트리밍 처리 시작: {csv_path}")
        
        # 출력 디렉토리 생성
        output_dir = os.path.dirname(output_path)
        if output_dir:
            os.makedirs(output_dir, exist_ok=True)
        
        # 첫 번째 청크로 컬럼 확인
        first_chunk = pd.read_csv(csv_path, nrows=1)
        if 'date_time' not in first_chunk.columns or 'active_power' not in first_chunk.columns:
            logger.warning(f"필요한 컬럼이 없습니다: {csv_path}")
            logger.info(f"사용 가능한 컬럼: {list(first_chunk.columns)}")
            return False
        
        # 청크 단위로 파일 읽기 및 처리
        processed_data = []
        chunk_count = 0
        
        for chunk in pd.read_csv(csv_path, chunksize=chunk_size):
            chunk_count += 1
            logger.info(f"청크 {chunk_count} 처리 중... (행 수: {len(chunk)})")
            
            # 필요한 컬럼만 선택
            chunk_filtered = chunk[['date_time', 'active_power']].copy()
            
            # date_time을 datetime으로 변환
            chunk_filtered['date_time'] = pd.to_datetime(chunk_filtered['date_time'])
            
            # 1시간 단위로 다운샘플링 (평균값 사용)
            chunk_resampled = chunk_filtered.set_index('date_time').resample('1H').mean().reset_index()
            
            # NaN 값 제거
            chunk_resampled = chunk_resampled.dropna()
            
            if not chunk_resampled.empty:
                processed_data.append(chunk_resampled)
            
            # 메모리 정리
            del chunk, chunk_filtered, chunk_resampled
        
        # 모든 청크 데이터 결합
        if processed_data:
            final_data = pd.concat(processed_data, ignore_index=True)
            
            # 최종 다운샘플링 (중복 시간대 처리)
            final_data = final_data.set_index('date_time').resample('1H').mean().reset_index()
            final_data = final_data.dropna()
            
            # 처리된 데이터 저장
            final_data.to_csv(output_path, index=False)
            logger.info(f"처리 완료: {output_path} (총 {len(final_data)}개 시간대)")
            
            # 메모리 정리
            del processed_data, final_data
            return True
        else:
            logger.warning(f"처리할 데이터가 없습니다: {csv_path}")
            return False
        
    except Exception as e:
        logger.error(f"CSV 파일 처리 중 오류 발생: {csv_path}, 오류: {str(e)}")
        return False

def get_zip_file_list(zip_path):
    """
    ZIP 파일 내의 CSV 파일 목록을 가져오기
    
    Args:
        zip_path (str): ZIP 파일 경로
    Returns:
        list: CSV 파일 경로 목록
    """
    try:
        # 7-Zip을 사용하여 파일 목록 가져오기
        seven_zip_paths = [
            r"C:\Program Files\7-Zip\7z.exe",
            r"C:\Program Files (x86)\7-Zip\7z.exe",
            "7z.exe"
        ]
        
        seven_zip_cmd = None
        for path in seven_zip_paths:
            if os.path.exists(path) or path == "7z.exe":
                seven_zip_cmd = path
                break
        
        if seven_zip_cmd:
            # 7-Zip으로 파일 목록 가져오기
            cmd = [seven_zip_cmd, "l", zip_path]
            result = subprocess.run(cmd, capture_output=True, text=True)
            
            if result.returncode == 0:
                # CSV 파일들만 필터링
                csv_files = []
                for line in result.stdout.split('\n'):
                    if line.strip().endswith('.csv'):
                        # 파일 경로 추출 (7-Zip 출력 형식에 따라 조정 필요)
                        parts = line.strip().split()
                        if len(parts) > 0:
                            file_path = parts[-1]  # 마지막 부분이 파일 경로
                            if file_path.endswith('.csv'):
                                csv_files.append(file_path)
                return csv_files
            else:
                logger.error(f"7-Zip 파일 목록 조회 실패: {result.stderr}")
                return []
        else:
            # 표준 zipfile로 시도
            with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                csv_files = [f for f in zip_ref.namelist() if f.endswith('.csv')]
            return csv_files
            
    except Exception as e:
        logger.error(f"ZIP 파일 목록 조회 중 오류: {str(e)}")
        return []

def extract_and_process_zip_batch(zip_path, output_base_path, batch_size=10, temp_dir=None):
    """
    ZIP 파일을 배치 단위로 선택적 압축 해제하고 CSV 파일들을 처리
    
    Args:
        zip_path (str): ZIP 파일 경로
        output_base_path (str): 처리된 파일들을 저장할 기본 경로
        batch_size (int): 한 번에 처리할 파일 수
        temp_dir (str): 임시 압축 해제 디렉토리
    """
    if temp_dir is None:
        temp_dir = os.path.join(os.path.dirname(zip_path), "temp_extract")
    
    try:
        logger.info(f"ZIP 파일 배치 처리 시작: {zip_path}")
        logger.info(f"배치 크기: {batch_size}개 파일")
        
        # ZIP 파일 내 CSV 파일 목록 가져오기
        csv_file_list = get_zip_file_list(zip_path)
        logger.info(f"ZIP 파일 내 CSV 파일 수: {len(csv_file_list)}")
        
        if not csv_file_list:
            logger.error("ZIP 파일에서 CSV 파일을 찾을 수 없습니다.")
            return 0, 1
        
        processed_count = 0
        error_count = 0
        
        # 배치 단위로 처리
        for i in range(0, len(csv_file_list), batch_size):
            batch_files = csv_file_list[i:i + batch_size]
            batch_num = (i // batch_size) + 1
            total_batches = (len(csv_file_list) + batch_size - 1) // batch_size
            
            logger.info(f"배치 {batch_num}/{total_batches} 처리 시작 ({len(batch_files)}개 파일)")
            
            # 임시 디렉토리 생성 (배치마다 새로 생성)
            if os.path.exists(temp_dir):
                shutil.rmtree(temp_dir)
            os.makedirs(temp_dir)
            
            try:
                # 7-Zip을 사용하여 선택적 압축 해제
                seven_zip_paths = [
                    r"C:\Program Files\7-Zip\7z.exe",
                    r"C:\Program Files (x86)\7-Zip\7z.exe",
                    "7z.exe"
                ]
                
                seven_zip_cmd = None
                for path in seven_zip_paths:
                    if os.path.exists(path) or path == "7z.exe":
                        seven_zip_cmd = path
                        break
                
                if seven_zip_cmd:
                    # 배치 파일들을 선택적으로 압축 해제
                    for csv_file in batch_files:
                        cmd = [seven_zip_cmd, "x", zip_path, csv_file, f"-o{temp_dir}", "-y"]
                        result = subprocess.run(cmd, capture_output=True, text=True)
                        
                        if result.returncode != 0:
                            logger.warning(f"파일 압축 해제 실패: {csv_file}")
                            error_count += 1
                            continue
                    
                    logger.info(f"배치 {batch_num} 압축 해제 완료")
                else:
                    # 표준 zipfile로 시도
                    with zipfile.ZipFile(zip_path, 'r') as zip_ref:
                        for csv_file in batch_files:
                            try:
                                zip_ref.extract(csv_file, temp_dir)
                            except Exception as e:
                                logger.warning(f"파일 압축 해제 실패: {csv_file}, 오류: {str(e)}")
                                error_count += 1
                                continue
                    logger.info(f"배치 {batch_num} 압축 해제 완료")
                
                # 압축 해제된 파일들 처리
                for csv_file in batch_files:
                    try:
                        # 압축 해제된 파일 경로
                        extracted_file = os.path.join(temp_dir, csv_file)
                        
                        if os.path.exists(extracted_file):
                            # 출력 경로 계산
                            output_path = os.path.join(output_base_path, csv_file)
                            
                            # CSV 파일 처리
                            if process_csv_file_streaming(extracted_file, output_path):
                                processed_count += 1
                            else:
                                error_count += 1
                        else:
                            logger.warning(f"압축 해제된 파일을 찾을 수 없습니다: {extracted_file}")
                            error_count += 1
                            
                    except Exception as e:
                        logger.error(f"파일 처리 중 오류: {csv_file}, 오류: {str(e)}")
                        error_count += 1
                
                logger.info(f"배치 {batch_num}/{total_batches} 완료 - 성공: {processed_count}, 실패: {error_count}")
                
            finally:
                # 배치 처리 후 임시 디렉토리 정리
                if os.path.exists(temp_dir):
                    logger.info(f"배치 {batch_num} 임시 디렉토리 정리...")
                    shutil.rmtree(temp_dir)
                
                # 배치 처리 후 잠시 대기 (디스크 정리 시간)
                time.sleep(2)
        
        logger.info(f"ZIP 파일 처리 완료: {zip_path}")
        logger.info(f"총 결과 - 성공: {processed_count}개, 실패: {error_count}개")
        
        return processed_count, error_count
        
    except Exception as e:
        logger.error(f"ZIP 파일 처리 중 오류 발생: {zip_path}, 오류: {str(e)}")
        # 임시 디렉토리 정리
        if os.path.exists(temp_dir):
            logger.info("오류 발생으로 인한 임시 디렉토리 정리...")
            shutil.rmtree(temp_dir)
        return 0, 1

def process_ts_data_streaming(ts_zip_path, output_path, batch_size=10):
    """
    TS 데이터 스트리밍 처리 메인 함수
    
    Args:
        ts_zip_path (str): TS.zip 파일 경로
        output_path (str): 처리된 데이터를 저장할 경로
        batch_size (int): 한 번에 처리할 파일 수
    """
    logger.info("TS 데이터 스트리밍 처리 시작")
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
    processed_count, error_count = extract_and_process_zip_batch(ts_zip_path, output_path, batch_size)
    
    logger.info("TS 데이터 스트리밍 처리 완료")
    logger.info(f"총 처리 결과 - 성공: {processed_count}개, 실패: {error_count}개")

def main():
    """메인 실행 함수"""
    # 경로 설정
    ts_zip_path = r"D:\129.전기 인프라 지능화를 위한 가전기기 전력 사용량 데이터\3.개방데이터\1.데이터\Training\01.원천데이터\TS.zip"
    output_path = r"C:\Users\SSAFY\Desktop\time_series"
    
    # 배치 크기 설정 (한 번에 처리할 파일 수)
    batch_size = 2  # 디스크 용량에 따라 조정 가능 (작을수록 안전)
    
    # TS 데이터 스트리밍 처리 실행
    process_ts_data_streaming(ts_zip_path, output_path, batch_size)

if __name__ == "__main__":
    main()