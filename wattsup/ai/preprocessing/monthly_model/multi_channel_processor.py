import os
import json
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Tuple, Optional
import warnings
warnings.filterwarnings('ignore')

# GPU device 4 설정 (공용 서버용)
os.environ['CUDA_VISIBLE_DEVICES'] = '4'

# 채널 번호 기반 가전기기 종류 매핑 딕셔너리
CHANNEL_APPLIANCE_MAPPING = {
    'ch01': '메인분전반',  # 전체 전력
    'ch02': 'TV',
    'ch03': '선풍기',
    'ch04': '전기포트',
    'ch05': '전기밥솥',
    'ch06': '세탁기',
    'ch07': '헤어드라이기',
    'ch08': '진공청소기',
    'ch09': '전자레인지',
    'ch10': '에어프라이어',
    'ch11': '의류건조기',
    'ch12': '식기세척기',
    'ch13': '에어컨',
    'ch14': '전기장판',
    'ch15': '온수매트',
    'ch16': '인덕션',
    'ch17': '컴퓨터',
    'ch18': '전기다리미',
    'ch19': '공기청정기',
    'ch20': '제습기',
    'ch21': '일반냉장고',
    'ch22': '김치냉장고',
    'ch23': '무선공유기',
    'ch24': '기타'
}

# 채널 번호를 숫자로 변환하는 함수
def channel_to_number(channel_id: str) -> int:
    """채널 ID를 숫자로 변환 (ch01 -> 1, ch02 -> 2, ...)"""
    try:
        return int(channel_id.replace('ch', ''))
    except ValueError:
        return 0  # 잘못된 형식의 경우 0 반환

# 가구 유형 매핑 딕셔너리
HOUSE_TYPE_MAPPING = {
    '1인 가구': 0,
    '2~3인 가구': 1,
    '4인 이상 가구': 2
}

# 기기 유형 매핑 딕셔너리
DEVICE_TYPE_MAPPING = {
    'main power': 0,  # 메인 분전반 (전체 전력)
    'type1': 1,        # 개별 가전기기
    'type2': 2,
    'type3': 3,
    'type4': 4,
}

class MultiChannelDataProcessor:
    """
    다중 채널 시계열 데이터와 메타데이터를 매핑하고 TFT 모델 학습을 위한 데이터셋을 생성하는 클래스
    한 가정의 모든 채널을 동시에 예측하는 구조
    """
    
    def __init__(self, 
                 meta_data_path: str = "./data/TL",
                 time_series_path: str = "./data/time_series_processed",
                 window_size: int = 14,
                 prediction_length: int = 7):
        """
        Args:
            meta_data_path: 메타데이터가 있는 TL 폴더 경로
            time_series_path: 시계열 데이터가 있는 time_series_processed 폴더 경로
            window_size: 슬라이딩 윈도우 크기 (일 단위)
            prediction_length: 예측 길이 (일 단위)
        """
        self.meta_data_path = meta_data_path
        self.time_series_path = time_series_path
        self.window_size = window_size
        self.prediction_length = prediction_length
        self.processed_data = {}
        
    def load_meta_data(self, house_id: str, channel_id: str, date: str) -> Optional[Dict]:
        """특정 가정의 특정 채널의 특정 날짜 메타데이터를 로드"""
        meta_file_path = os.path.join(
            self.meta_data_path, 
            house_id, 
            channel_id, 
            f"H{house_id.split('_')[1]}_{channel_id}_{date}.json"
        )
        
        try:
            with open(meta_file_path, 'r', encoding='utf-8') as f:
                meta_data = json.load(f)
            return meta_data
        except FileNotFoundError:
            return None
        except Exception as e:
            print(f"메타데이터 로드 중 오류 발생: {e}")
            return None
    
    def load_time_series_data(self, house_id: str, channel_id: str, date: str) -> Optional[pd.DataFrame]:
        """특정 가정의 특정 채널의 특정 날짜 시계열 데이터를 로드"""
        ts_file_path = os.path.join(
            self.time_series_path,
            house_id,
            channel_id,
            f"H{house_id.split('_')[1]}_{channel_id}_{date}.csv"
        )
        
        try:
            df = pd.read_csv(ts_file_path)
            df['date_time'] = pd.to_datetime(df['date_time'])
            return df
        except FileNotFoundError:
            return None
        except Exception as e:
            print(f"시계열 데이터 로드 중 오류 발생: {e}")
            return None
    
    def process_meta_data(self, meta_data: Dict, channel_id: str) -> Dict:
        """메타데이터를 처리하여 모델에 사용할 수 있는 형태로 변환"""
        try:
            meta = meta_data['meta']
        except (KeyError, TypeError) as e:
            print(f"    ⚠️ 메타데이터 구조 오류 (채널 {channel_id}): {e}")
            # 기본 메타데이터 구조 생성
            meta = {}
        
        # 가구 유형 범주화
        house_type = meta.get('house_type')
        house_type_encoded = HOUSE_TYPE_MAPPING.get(house_type, 1)
        
        # 기기 유형 범주화
        device_type = meta.get('type')
        device_type_encoded = DEVICE_TYPE_MAPPING.get(device_type, 1)
        
        # 에너지 효율성 처리
        energy_efficiency = meta.get('energy_efficiency', 'unknown')
        if energy_efficiency == 'unknown':
            energy_efficiency_encoded = -1
        else:
            try:
                energy_efficiency_encoded = float(energy_efficiency)
            except (ValueError, TypeError):
                energy_efficiency_encoded = -1
        
        # 채널 번호 기반 가전기기 범주화
        channel_number = channel_to_number(channel_id)
        max_channels = 24  # 최대 채널 수
        
        # 채널별 원-핫 인코딩 (현재 채널만 1, 나머지는 0)
        channel_categories = [0] * max_channels
        if 1 <= channel_number <= max_channels:
            channel_categories[channel_number - 1] = 1
        
        # extra_appliances 범주화 (기존 방식 유지)
        extra_appliances = meta.get('extra_appliances', [])
        appliance_categories = [0] * len(CHANNEL_APPLIANCE_MAPPING)
        
        for appliance in extra_appliances:
            appliance = appliance.strip()
            # 채널 매핑에서 해당 가전기기 찾기
            for ch_id, appliance_name in CHANNEL_APPLIANCE_MAPPING.items():
                if appliance_name in appliance or appliance in appliance_name:
                    ch_num = channel_to_number(ch_id)
                    if 1 <= ch_num <= len(appliance_categories):
                        appliance_categories[ch_num - 1] = 1
                    break
            else:
                # 매핑되지 않은 경우 마지막 인덱스(기타)에 설정
                appliance_categories[-1] = 1
        
        # 기상 데이터 처리 (안전한 타입 변환)
        def safe_float_convert(value, default=0.0):
            """안전한 float 변환 함수"""
            if value is None or value == '' or value == 'unknown':
                return default
            try:
                return float(value)
            except (ValueError, TypeError):
                return default
        
        temperature = safe_float_convert(meta.get('temperature', 0))
        windchill = safe_float_convert(meta.get('windchill', 0))
        humidity = safe_float_convert(meta.get('humidity', 0))
        
        # 디버깅: 문제가 있는 값들 로깅
        if meta.get('windchill') == '' or meta.get('temperature') == '' or meta.get('humidity') == '':
            print(f"    ⚠️ 빈 값 발견 (채널 {channel_id}): windchill='{meta.get('windchill')}', temperature='{meta.get('temperature')}', humidity='{meta.get('humidity')}'")
        
        # 가동 패턴 정보 처리
        try:
            active_inactive = meta_data.get('labels', {}).get('active_inactive', [])
        except (KeyError, TypeError):
            active_inactive = []
            
        operation_hours = 0
        operation_pattern = [0] * 24
        
        for period in active_inactive:
            if len(period) >= 2:
                start_time = pd.to_datetime(period[0])
                end_time = pd.to_datetime(period[1])
                
                duration = (end_time - start_time).total_seconds() / 3600
                operation_hours += duration
                
                start_hour = start_time.hour
                end_hour = end_time.hour
                
                if start_hour <= end_hour:
                    for hour in range(start_hour, min(end_hour + 1, 24)):
                        operation_pattern[hour] = 1
                else:
                    for hour in range(start_hour, 24):
                        operation_pattern[hour] = 1
                    for hour in range(0, min(end_hour + 1, 24)):
                        operation_pattern[hour] = 1
        
        processed_meta = {
            'house_type_encoded': house_type_encoded,
            'device_type_encoded': device_type_encoded,
            'energy_efficiency_encoded': energy_efficiency_encoded,
            'channel_categories': channel_categories,  # 채널 번호 기반 범주화
            'appliance_categories': appliance_categories,  # extra_appliances 범주화
            'temperature': temperature,
            'windchill': windchill,
            'humidity': humidity,
            'operation_hours': operation_hours,
            'operation_pattern': operation_pattern,
            'original_meta': meta
        }
        
        return processed_meta
    
    def aggregate_hourly_to_daily(self, hourly_df: pd.DataFrame, processed_meta: Dict) -> Dict:
        """1시간 단위 데이터를 1일 단위로 집계"""
        if hourly_df.empty:
            return {}
        
        daily_stats = {
            'date': hourly_df['date_time'].dt.date.iloc[0],
            'total_consumption': hourly_df['active_power'].sum(),
            'avg_consumption': hourly_df['active_power'].mean(),
            'max_consumption': hourly_df['active_power'].max(),
            'min_consumption': hourly_df['active_power'].min(),
            'std_consumption': hourly_df['active_power'].std(),
            'peak_hour': hourly_df.loc[hourly_df['active_power'].idxmax(), 'date_time'].hour,
            'off_peak_hour': hourly_df.loc[hourly_df['active_power'].idxmin(), 'date_time'].hour,
            'hourly_data': hourly_df['active_power'].tolist(),
            
            # 메타데이터 정보 추가
            'house_type_encoded': processed_meta['house_type_encoded'],
            'device_type_encoded': processed_meta['device_type_encoded'],
            'energy_efficiency_encoded': processed_meta['energy_efficiency_encoded'],
            'channel_categories': processed_meta['channel_categories'],
            'appliance_categories': processed_meta['appliance_categories'],
            'temperature': processed_meta['temperature'],
            'windchill': processed_meta['windchill'],
            'humidity': processed_meta['humidity'],
            'operation_hours': processed_meta['operation_hours'],
            'operation_pattern': processed_meta['operation_pattern']
        }
        
        return daily_stats
    
    def process_house_multi_channel_data(self, house_id: str) -> Dict:
        """
        특정 가정의 모든 채널 데이터를 동시에 처리
        
        Args:
            house_id: 가정 ID
            
        Returns:
            처리된 가정의 다중 채널 데이터
        """
        print(f"가정 {house_id} 다중 채널 데이터 처리 중...")
        
        house_data = {
            'house_id': house_id,
            'channels': {},
            'multi_channel_windows': []
        }
        
        # 가정 폴더 경로
        house_meta_path = os.path.join(self.meta_data_path, house_id)
        house_ts_path = os.path.join(self.time_series_path, house_id)
        
        if not os.path.exists(house_meta_path) or not os.path.exists(house_ts_path):
            print(f"가정 {house_id}의 폴더를 찾을 수 없습니다.")
            return house_data
        
        # 모든 채널의 데이터를 수집
        all_channel_data = {}
        available_dates = set()
        
        for channel_dir in os.listdir(house_meta_path):
            if not os.path.isdir(os.path.join(house_meta_path, channel_dir)):
                continue
                
            channel_id = channel_dir
            print(f"  채널 {channel_id} 처리 중...")
            
            channel_data = {
                'channel_id': channel_id,
                'daily_data': [],
                'meta_info': {}
            }
            
            # 해당 채널의 모든 날짜 파일 처리
            channel_meta_path = os.path.join(house_meta_path, channel_dir)
            channel_ts_path = os.path.join(house_ts_path, channel_dir)
            
            if not os.path.exists(channel_ts_path):
                print(f"    시계열 데이터 폴더가 없습니다: {channel_ts_path}")
                continue
            
            # 날짜별로 데이터 매핑 및 처리
            for meta_file in os.listdir(channel_meta_path):
                if not meta_file.endswith('.json'):
                    continue
                
                date_str = meta_file.split('_')[-1].replace('.json', '')
                
                # 메타데이터 로드
                meta_data = self.load_meta_data(house_id, channel_id, date_str)
                if meta_data is None:
                    continue
                
                # 시계열 데이터 로드
                ts_data = self.load_time_series_data(house_id, channel_id, date_str)
                if ts_data is None:
                    continue
                
                # 메타데이터 처리
                processed_meta = self.process_meta_data(meta_data, channel_id)
                
                # 일일 데이터로 집계
                daily_stats = self.aggregate_hourly_to_daily(ts_data, processed_meta)
                if not daily_stats:
                    continue
                
                # 원본 메타데이터 정보 추가
                daily_stats.update({
                    'original_meta': meta_data['meta'],
                    'original_labels': meta_data['labels']
                })
                
                channel_data['daily_data'].append(daily_stats)
                available_dates.add(date_str)
            
            # 날짜순으로 정렬
            channel_data['daily_data'].sort(key=lambda x: x['date'])
            all_channel_data[channel_id] = channel_data
            house_data['channels'][channel_id] = channel_data
        
        # 공통 날짜만 사용하여 다중 채널 윈도우 생성
        common_dates = sorted(available_dates)
        print(f"  공통 날짜 수: {len(common_dates)}")
        
        # 윈도우 생성 조건: window_size + prediction_length 필요
        min_required_days = self.window_size + self.prediction_length
        if len(common_dates) >= min_required_days:
            print(f"  윈도우 생성 가능: {len(common_dates)}일 >= {min_required_days}일")
            multi_channel_windows = self.create_multi_channel_windows(all_channel_data, common_dates)
            house_data['multi_channel_windows'] = multi_channel_windows
            print(f"  생성된 윈도우 수: {len(multi_channel_windows)}")
        else:
            print(f"  윈도우 생성 불가: {len(common_dates)}일 < {min_required_days}일 (필요)")
            house_data['multi_channel_windows'] = []
        
        return house_data
    
    def create_multi_channel_windows(self, 
                                   all_channel_data: Dict, 
                                   common_dates: List[str],
                                   window_size: int = None, 
                                   step_size: int = 1,
                                   prediction_length: int = None) -> List[Dict]:
        """
        다중 채널 슬라이딩 윈도우를 생성
        
        Args:
            all_channel_data: 모든 채널의 데이터
            common_dates: 공통 날짜 리스트
            window_size: 윈도우 크기 (일 단위, None이면 인스턴스 변수 사용)
            step_size: 스텝 크기 (일 단위)
            prediction_length: 예측 길이 (일 단위, None이면 인스턴스 변수 사용)
            
        Returns:
            다중 채널 슬라이딩 윈도우 데이터 리스트
        """
        # 기본값 설정
        if window_size is None:
            window_size = self.window_size
        if prediction_length is None:
            prediction_length = self.prediction_length
            
        windows = []
        max_start_idx = len(common_dates) - window_size - prediction_length + 1
        
        print(f"    윈도우 생성 파라미터:")
        print(f"      총 날짜 수: {len(common_dates)}")
        print(f"      윈도우 크기: {window_size}")
        print(f"      예측 길이: {prediction_length}")
        print(f"      최대 시작 인덱스: {max_start_idx}")
        
        for i in range(0, max_start_idx, step_size):
            window_dates = common_dates[i:i + window_size]
            target_dates = common_dates[i + window_size:i + window_size + prediction_length]
            
            # 윈도우 데이터 구성
            window = {
                'window_id': f"window_{i}",
                'start_date': window_dates[0],
                'end_date': window_dates[-1],
                'target_start_date': target_dates[0],
                'target_end_date': target_dates[-1],
                'sequence_length': len(window_dates),
                'prediction_length': len(target_dates),
                'channels': {},
                'static_features': {}
            }
            
            # 각 채널별로 윈도우 데이터 구성
            for channel_id, channel_data in all_channel_data.items():
                channel_window_data = []
                
                # 해당 채널의 윈도우 기간 데이터 추출
                for date_str in window_dates:
                    day_data = next((d for d in channel_data['daily_data'] 
                                   if d['date'].strftime('%Y%m%d') == date_str), None)
                    if day_data:
                        channel_window_data.append(day_data)
                
                if len(channel_window_data) == window_size:
                    # 채널별 특성 추출
                    channel_features = []
                    for day_data in channel_window_data:
                        features = {
                            # 전력 사용량 관련 특성
                            'total_consumption': day_data['total_consumption'],
                            'avg_consumption': day_data['avg_consumption'],
                            'max_consumption': day_data['max_consumption'],
                            'min_consumption': day_data['min_consumption'],
                            'std_consumption': day_data['std_consumption'],
                            'peak_hour': day_data['peak_hour'],
                            'off_peak_hour': day_data['off_peak_hour'],
                            'hourly_pattern': day_data['hourly_data'],
                            
                            # 기상 특성
                            'temperature': day_data['temperature'],
                            'windchill': day_data['windchill'],
                            'humidity': day_data['humidity'],
                            
                            # 가동 패턴 특성
                            'operation_hours': day_data['operation_hours'],
                            'operation_pattern': day_data['operation_pattern'],
                            
                            # 정적 특성 (윈도우 생성 시 필요)
                            'house_type_encoded': day_data['house_type_encoded'],
                            'device_type_encoded': day_data['device_type_encoded'],
                            'energy_efficiency_encoded': day_data['energy_efficiency_encoded'],
                            'channel_categories': day_data['channel_categories'],
                            'appliance_categories': day_data['appliance_categories']
                        }
                        channel_features.append(features)
                    
                    window['channels'][channel_id] = {
                        'features': channel_features,
                        'channel_id': channel_id
                    }
            
            # 정적 특성 추출 (첫 번째 채널의 첫 번째 날 데이터 사용)
            if window['channels']:
                first_channel_id = list(window['channels'].keys())[0]
                first_day = window['channels'][first_channel_id]['features'][0]
                
                window['static_features'] = {
                    'house_type_encoded': first_day['house_type_encoded'],
                    'device_type_encoded': first_day['device_type_encoded'],
                    'energy_efficiency_encoded': first_day['energy_efficiency_encoded'],
                    'channel_categories': first_day['channel_categories'],
                    'appliance_categories': first_day['appliance_categories']
                }
            
            # 타겟 데이터 추출 (모든 채널의 예측 기간 데이터)
            if len(window['channels']) > 0:
                target_data = {}
                for channel_id, channel_data in all_channel_data.items():
                    channel_targets = []
                    
                    for date_str in target_dates:
                        day_data = next((d for d in channel_data['daily_data'] 
                                       if d['date'].strftime('%Y%m%d') == date_str), None)
                        if day_data:
                            channel_targets.append(day_data['total_consumption'])
                    
                    if len(channel_targets) == prediction_length:
                        target_data[channel_id] = channel_targets
                
                if len(target_data) == len(window['channels']):
                    window['targets'] = target_data
                    windows.append(window)
        
        print(f"    실제 생성된 윈도우 수: {len(windows)}")
        return windows
    
    def process_all_houses_multi_channel(self, max_houses: Optional[int] = None) -> Dict:
        """
        모든 가정의 다중 채널 데이터를 처리
        
        Args:
            max_houses: 처리할 최대 가정 수 (None이면 모든 가정)
            
        Returns:
            모든 가정의 처리된 다중 채널 데이터
        """
        print("모든 가정 다중 채널 데이터 처리 시작...")
        
        all_data = {
            'houses': {},
            'total_windows': 0,
            'summary': {}
        }
        
        # 가정 폴더 목록 가져오기
        house_dirs = [d for d in os.listdir(self.meta_data_path) 
                     if os.path.isdir(os.path.join(self.meta_data_path, d)) and d.startswith('house_')]
        
        if max_houses:
            house_dirs = house_dirs[:max_houses]
        
        print(f"총 {len(house_dirs)}개 가정 처리 예정")
        
        for house_dir in house_dirs:
            house_id = house_dir
            house_data = self.process_house_multi_channel_data(house_id)
            all_data['houses'][house_id] = house_data
            all_data['total_windows'] += len(house_data['multi_channel_windows'])
        
        # 요약 정보 생성
        all_data['summary'] = {
            'total_houses': len(all_data['houses']),
            'total_windows': all_data['total_windows'],
            'avg_windows_per_house': all_data['total_windows'] / len(all_data['houses']) if all_data['houses'] else 0
        }
        
        print(f"다중 채널 데이터 처리 완료!")
        print(f"총 가정 수: {all_data['summary']['total_houses']}")
        print(f"총 윈도우 수: {all_data['summary']['total_windows']}")
        print(f"가정당 평균 윈도우 수: {all_data['summary']['avg_windows_per_house']:.2f}")
        
        return all_data
    
    def save_processed_data(self, data: Dict, output_path: str):
        """처리된 데이터를 파일로 저장"""
        import pickle
        
        with open(output_path, 'wb') as f:
            pickle.dump(data, f)
        
        print(f"처리된 다중 채널 데이터가 저장되었습니다: {output_path}")
    
    def load_processed_data(self, input_path: str) -> Dict:
        """저장된 처리된 데이터를 로드"""
        import pickle
        
        with open(input_path, 'rb') as f:
            data = pickle.load(f)
        
        print(f"처리된 다중 채널 데이터가 로드되었습니다: {input_path}")
        return data


def main():
    """메인 실행 함수"""
    # 다중 채널 데이터 프로세서 초기화
    processor = MultiChannelDataProcessor()
    
    # 모든 가정 데이터 처리 (처음 몇 개 가정만 테스트)
    print("테스트용으로 처음 2개 가정만 처리합니다...")
    processed_data = processor.process_all_houses_multi_channel(max_houses=2)
    
    # 처리된 데이터 저장
    output_path = "./multi_channel_processed_data.pkl"
    processor.save_processed_data(processed_data, output_path)
    
    # 결과 요약 출력
    print("\n=== 다중 채널 처리 결과 요약 ===")
    for house_id, house_data in processed_data['houses'].items():
        print(f"\n가정 {house_id}:")
        print(f"  채널 수: {len(house_data['channels'])}")
        print(f"  다중 채널 윈도우 수: {len(house_data['multi_channel_windows'])}")
        
        for channel_id, channel_data in house_data['channels'].items():
            print(f"    채널 {channel_id}: {len(channel_data['daily_data'])}일 데이터")
        
        # 첫 번째 윈도우의 구조 확인
        if house_data['multi_channel_windows']:
            first_window = house_data['multi_channel_windows'][0]
            print(f"    윈도우 구조: {len(first_window['channels'])}개 채널, "
                  f"시퀀스 길이: {first_window['sequence_length']}, "
                  f"예측 길이: {first_window['prediction_length']}")


if __name__ == "__main__":
    main()
