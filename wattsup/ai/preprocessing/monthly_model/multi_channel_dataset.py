import os
import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset, DataLoader
from typing import Dict, List, Tuple, Optional
import pickle
from sklearn.preprocessing import StandardScaler, LabelEncoder
import warnings
warnings.filterwarnings('ignore')

# GPU device 4 설정 (공용 서버용)
os.environ['CUDA_VISIBLE_DEVICES'] = '4'

class MultiChannelTFTDataset(Dataset):
    """
    다중 채널 Temporal Fusion Transformer 모델을 위한 데이터셋 클래스
    """
    
    def __init__(self, 
                 processed_data: Dict,
                 sequence_length: int = 14,
                 prediction_length: int = 30,
                 target_column: str = 'total_consumption',
                 scaler: Optional[StandardScaler] = None,
                 target_scaler: Optional[StandardScaler] = None,
                 channel_scalers: Optional[Dict[int, StandardScaler]] = None):
        """
        Args:
            processed_data: multi_channel_processor.py에서 처리된 데이터
            sequence_length: 입력 시퀀스 길이 (일 단위)
            prediction_length: 예측 길이 (일 단위)
            target_column: 예측할 타겟 컬럼
            scaler: 입력 특성 정규화를 위한 스케일러
            target_scaler: 타겟 정규화를 위한 스케일러 (전체)
            channel_scalers: 채널별 타겟 정규화를 위한 스케일러 딕셔너리
        """
        self.sequence_length = sequence_length
        self.prediction_length = prediction_length
        self.target_column = target_column
        self.scaler = scaler
        self.target_scaler = target_scaler
        self.channel_scalers = channel_scalers
        
        # 데이터 전처리
        self.features, self.targets, self.static_features = self._prepare_data(processed_data)
        
        # 입력 특성 정규화
        if self.scaler is None:
            self.scaler = StandardScaler()
            # 다중 채널 데이터를 정규화하기 위해 reshape
            original_shape = self.features.shape
            reshaped_features = self.features.reshape(-1, self.features.shape[-1])
            self.features = self.scaler.fit_transform(reshaped_features)
            self.features = self.features.reshape(original_shape)
        else:
            original_shape = self.features.shape
            reshaped_features = self.features.reshape(-1, self.features.shape[-1])
            self.features = self.scaler.transform(reshaped_features)
            self.features = self.features.reshape(original_shape)
        
        # 타겟 정규화 (채널별 또는 전체)
        if self.channel_scalers is None:
            # 채널별 스케일러가 없는 경우 전체 스케일러 사용
            if self.target_scaler is None:
                self.target_scaler = StandardScaler()
                # 타겟 데이터를 정규화하기 위해 reshape
                original_target_shape = self.targets.shape
                reshaped_targets = self.targets.reshape(-1, self.targets.shape[-1])
                self.targets = self.target_scaler.fit_transform(reshaped_targets)
                self.targets = self.targets.reshape(original_target_shape)
            else:
                original_target_shape = self.targets.shape
                reshaped_targets = self.targets.reshape(-1, self.targets.shape[-1])
                self.targets = self.target_scaler.transform(reshaped_targets)
                self.targets = self.targets.reshape(original_target_shape)
        else:
            # 채널별 스케일러 사용
            self._normalize_targets_by_channel()
        
        # 시퀀스 데이터 생성
        self.sequences = self._create_sequences()
    
    def _normalize_targets_by_channel(self):
        """채널별로 타겟 데이터를 정규화"""
        if self.channel_scalers is None:
            # 채널별 스케일러 초기화
            self.channel_scalers = {}
            for channel in range(24):  # 24개 채널
                self.channel_scalers[channel] = StandardScaler()
        
        # 각 채널별로 정규화
        for channel in range(24):
            if channel in self.channel_scalers:
                # 해당 채널의 데이터 추출 (num_windows, prediction_length)
                channel_data = self.targets[:, channel, :]
                
                # 2D로 reshape하여 스케일러 적용
                original_shape = channel_data.shape
                reshaped_data = channel_data.reshape(-1, 1)
                
                # 정규화 적용
                normalized_data = self.channel_scalers[channel].fit_transform(reshaped_data)
                self.targets[:, channel, :] = normalized_data.reshape(original_shape)
    
    def _prepare_data(self, processed_data: Dict) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """
        처리된 데이터를 다중 채널 TFT 모델에 맞게 변환
        
        Returns:
            features: 시계열 특성 데이터 (num_windows, num_channels, seq_len, feature_dim)
            targets: 타겟 데이터 (num_windows, num_channels, prediction_length)
            static_features: 정적 특성 데이터 (num_windows, static_feature_dim)
        """
        all_features = []
        all_targets = []
        all_static_features = []
        
        # 최대 채널 수 정의 (일관성을 위해)
        max_channels = 24  # ch01~ch24
        
        for house_id, house_data in processed_data['houses'].items():
            for window in house_data['multi_channel_windows']:
                if len(window['channels']) == 0:
                    continue
                
                # 채널별 특성 추출 (고정된 채널 수 사용)
                channel_features = []
                channel_targets = []
                
                # 채널 ID를 정렬하여 일관된 순서 보장
                sorted_channel_ids = sorted(window['channels'].keys())
                
                # 최대 채널 수만큼 채널 처리 (없는 채널은 0으로 패딩)
                for i in range(max_channels):
                    channel_id = f"ch{i+1:02d}"  # ch01, ch02, ..., ch24
                    
                    if channel_id in window['channels']:
                        # 실제 채널 데이터가 있는 경우
                        channel_data = window['channels'][channel_id]
                        
                        # 시계열 특성 추출
                        window_features = []
                        features_list = channel_data['features']
                        
                        # 시퀀스 길이 확인 및 조정
                        if len(features_list) != self.sequence_length:
                            print(f"경고: 채널 {channel_id}의 시퀀스 길이가 {len(features_list)}개입니다. {self.sequence_length}개로 조정합니다.")
                            if len(features_list) > self.sequence_length:
                                # 더 긴 경우 처음 14개만 사용
                                features_list = features_list[:self.sequence_length]
                            else:
                                # 더 짧은 경우 마지막 데이터로 패딩
                                while len(features_list) < self.sequence_length:
                                    features_list.append(features_list[-1] if features_list else {})
                        
                        for day_features in features_list:
                            # 특성 벡터 초기화
                            feature_vector = []
                            
                            # 빈 데이터 처리
                            if not day_features:
                                # 빈 데이터인 경우 0으로 채운 특성 벡터 생성
                                feature_vector = [0] * 59  # 59개 특성 모두 0
                            else:
                                # 1. 기본 전력 사용량 특성들 (7개)
                                basic_features = [
                                    day_features.get('total_consumption', 0),
                                    day_features.get('avg_consumption', 0),
                                    day_features.get('max_consumption', 0),
                                    day_features.get('min_consumption', 0),
                                    day_features.get('std_consumption', 0),
                                    day_features.get('peak_hour', 0),
                                    day_features.get('off_peak_hour', 0)
                                ]
                                feature_vector.extend(basic_features)
                                
                                # 2. 24시간 패턴 특성 (시간대별 소비량) (24개)
                                hourly_pattern = day_features.get('hourly_pattern', [])
                                # 정확히 24개로 강제 조정
                                if len(hourly_pattern) >= 24:
                                    hourly_features = hourly_pattern[:24]
                                else:
                                    # 24개보다 적은 경우 0으로 패딩
                                    hourly_features = hourly_pattern + [0] * (24 - len(hourly_pattern))
                                feature_vector.extend(hourly_features)
                                
                                # 3. 기상 특성 추가 (3개)
                                weather_features = [
                                    day_features.get('temperature', 0),
                                    day_features.get('windchill', 0),
                                    day_features.get('humidity', 0)
                                ]
                                feature_vector.extend(weather_features)
                                
                                # 4. 가동 시간 특성 추가 (1개)
                                operation_hours = [day_features.get('operation_hours', 0)]
                                feature_vector.extend(operation_hours)
                                
                                # 5. 24시간 가동 패턴 추가 (24개)
                                operation_pattern = day_features.get('operation_pattern', [])
                                # 정확히 24개로 강제 조정
                                if len(operation_pattern) >= 24:
                                    operation_features = operation_pattern[:24]
                                else:
                                    # 24개보다 적은 경우 0으로 패딩
                                    operation_features = operation_pattern + [0] * (24 - len(operation_pattern))
                                feature_vector.extend(operation_features)
                            
                            # 특성 벡터 길이 확인 및 조정 (59개로 고정)
                            if len(feature_vector) != 59:
                                print(f"경고: 특성 벡터 길이가 {len(feature_vector)}개입니다. 이 데이터를 건너뜁니다.")
                                continue  # 이 특성 벡터를 건너뛰고 다음으로
                            
                            window_features.append(feature_vector)
                        
                        # 시퀀스 길이 확인 및 조정 (14개로 고정)
                        if len(window_features) != self.sequence_length:
                            print(f"경고: 윈도우 특성 길이가 {len(window_features)}개입니다. {self.sequence_length}개로 조정합니다.")
                            if len(window_features) > self.sequence_length:
                                window_features = window_features[:self.sequence_length]
                            else:
                                # 마지막 특성으로 패딩
                                last_feature = window_features[-1] if window_features else [0] * 59
                                while len(window_features) < self.sequence_length:
                                    window_features.append(last_feature.copy())
                        
                        channel_features.append(window_features)
                        
                        # 타겟 데이터 (예측 기간의 총 소비량)
                        if 'targets' in window and channel_id in window['targets']:
                            channel_targets.append(window['targets'][channel_id])
                        else:
                            # 타겟이 없는 경우 0으로 패딩
                            channel_targets.append([0] * self.prediction_length)
                    else:
                        # 채널 데이터가 없는 경우 0으로 패딩
                        # 14일 * 59개 특성 = 826개 특성
                        empty_features = [[0] * 59 for _ in range(self.sequence_length)]
                        channel_features.append(empty_features)
                        channel_targets.append([0] * self.prediction_length)
                
                # 고정된 채널 수(24개)에 맞게 데이터 추가
                if len(channel_features) == max_channels and len(channel_targets) == max_channels:
                    all_features.append(channel_features)
                    all_targets.append(channel_targets)
                else:
                    print(f"경고: 채널 수가 {len(channel_features)}개입니다. 24개로 패딩합니다.")
                    # 24개보다 적은 경우 0으로 패딩
                    while len(channel_features) < max_channels:
                        # 14일 * 59개 특성 = 826개 특성
                        empty_features = [[0] * 59 for _ in range(self.sequence_length)]
                        channel_features.append(empty_features)
                        channel_targets.append([0] * self.prediction_length)
                    
                    all_features.append(channel_features)
                    all_targets.append(channel_targets)
                
                # 정적 특성 (윈도우의 static_features에서 추출)
                if 'static_features' in window:
                    static_features = window['static_features']
                    static_feature_vector = [
                        static_features['house_type_encoded'],
                        static_features['device_type_encoded'],
                        static_features['energy_efficiency_encoded']
                    ]
                    
                    # 채널 카테고리 원-핫 인코딩 추가
                    channel_categories = static_features['channel_categories']
                    static_feature_vector.extend(channel_categories)
                    
                    # 가전기기 카테고리 원-핫 인코딩 추가
                    appliance_categories = static_features['appliance_categories']
                    static_feature_vector.extend(appliance_categories)
                else:
                    # 기본값으로 설정
                    static_feature_vector = [0] * (3 + 24 + 24)  # 3개 기본 + 24개 채널 + 24개 가전기기 카테고리
                
                all_static_features.append(static_feature_vector)
        
        # 최종 shape 확인
        if all_features:
            print(f"데이터셋 생성 완료: {len(all_features)}개 윈도우")
            print(f"  각 윈도우: {len(all_features[0])}개 채널")
            print(f"  각 채널: {len(all_features[0][0])}개 시퀀스")
            print(f"  각 시퀀스: {len(all_features[0][0][0])}개 특성")
            
            # 특성 벡터 길이 검증
            all_correct = True
            incorrect_count = 0
            for i, window_features in enumerate(all_features[:3]):  # 처음 3개 윈도우만 확인
                for j, channel_features in enumerate(window_features[:3]):  # 처음 3개 채널만 확인
                    for k, sequence_features in enumerate(channel_features[:3]):  # 처음 3개 시퀀스만 확인
                        if len(sequence_features) != 59:
                            if incorrect_count < 5:  # 처음 5개만 출력
                                print(f"⚠️ 윈도우 {i}, 채널 {j}, 시퀀스 {k}: 길이 불일치! 예상: 59, 실제: {len(sequence_features)}")
                            incorrect_count += 1
                            all_correct = False
            
            if all_correct:
                print("✅ 모든 특성 벡터가 정확히 59개입니다!")
            else:
                print(f"⚠️ 총 {incorrect_count}개의 특성 벡터가 59개가 아닙니다.")
        else:
            print("⚠️ 유효한 윈도우가 없습니다. 모든 데이터가 건너뛰어졌을 수 있습니다.")
        
        return (np.array(all_features), 
                np.array(all_targets), 
                np.array(all_static_features))
    
    def _create_sequences(self) -> List[Dict]:
        """
        시퀀스 데이터 생성
        
        Returns:
            시퀀스 데이터 리스트
        """
        sequences = []
        
        for i in range(len(self.features)):
            sequence = {
                'features': self.features[i],
                'targets': self.targets[i],
                'static_features': self.static_features[i]
            }
            sequences.append(sequence)
        
        return sequences
    
    def __len__(self):
        return len(self.sequences)
    
    def __getitem__(self, idx):
        sequence = self.sequences[idx]
        
        return {
            'features': torch.FloatTensor(sequence['features']),
            'targets': torch.FloatTensor(sequence['targets']),
            'static_features': torch.FloatTensor(sequence['static_features'])
        }
    
    def inverse_transform_targets(self, normalized_targets):
        """
        정규화된 타겟을 원본 스케일로 역정규화
        
        Args:
            normalized_targets: 정규화된 타겟 데이터 (numpy array 또는 torch tensor)
            
        Returns:
            original_targets: 원본 스케일의 타겟 데이터
        """
        if torch.is_tensor(normalized_targets):
            # PyTorch tensor인 경우 numpy로 변환
            targets_np = normalized_targets.detach().cpu().numpy()
            is_tensor = True
        else:
            targets_np = normalized_targets
            is_tensor = False
        
        # 원본 shape 저장
        original_shape = targets_np.shape
        
        if self.channel_scalers is not None:
            # 채널별 역정규화
            original_targets = self._inverse_transform_by_channel(targets_np)
        else:
            # 전체 스케일러를 사용한 역정규화
            reshaped_targets = targets_np.reshape(-1, targets_np.shape[-1])
            original_targets = self.target_scaler.inverse_transform(reshaped_targets)
            original_targets = original_targets.reshape(original_shape)
        
        # 원래 타입으로 변환
        if is_tensor:
            return torch.FloatTensor(original_targets)
        else:
            return original_targets
    
    def _inverse_transform_by_channel(self, normalized_targets):
        """채널별로 역정규화 수행"""
        original_targets = np.zeros_like(normalized_targets)
        
        # 각 채널별로 역정규화
        for channel in range(24):
            if channel in self.channel_scalers:
                # 해당 채널의 데이터 추출
                channel_data = normalized_targets[:, channel, :]
                
                # 2D로 reshape하여 스케일러 적용
                original_shape = channel_data.shape
                reshaped_data = channel_data.reshape(-1, 1)
                
                # 역정규화 적용
                denormalized_data = self.channel_scalers[channel].inverse_transform(reshaped_data)
                original_targets[:, channel, :] = denormalized_data.reshape(original_shape)
        
        return original_targets


class MultiChannelTFTDataModule:
    """
    다중 채널 TFT 모델 학습을 위한 데이터 모듈
    """
    
    def __init__(self, 
                 processed_data_path: str,
                 batch_size: int = 32,
                 train_ratio: float = 0.7,
                 val_ratio: float = 0.15,
                 test_ratio: float = 0.15,
                 sequence_length: int = 14,
                 prediction_length: int = 30):
        """
        Args:
            processed_data_path: 처리된 데이터 파일 경로
            batch_size: 배치 크기
            train_ratio: 훈련 데이터 비율
            val_ratio: 검증 데이터 비율
            test_ratio: 테스트 데이터 비율
            sequence_length: 입력 시퀀스 길이
            prediction_length: 예측 길이
        """
        self.processed_data_path = processed_data_path
        self.batch_size = batch_size
        self.train_ratio = train_ratio
        self.val_ratio = val_ratio
        self.test_ratio = test_ratio
        self.sequence_length = sequence_length
        self.prediction_length = prediction_length
        
        # 데이터 로드
        self.processed_data = self._load_processed_data()
        
        # 데이터셋 생성
        self.train_dataset, self.val_dataset, self.test_dataset = self._create_datasets()
        
        # 데이터로더 생성
        self.train_loader, self.val_loader, self.test_loader = self._create_dataloaders()
    
    def _load_processed_data(self) -> Dict:
        """처리된 데이터 로드"""
        with open(self.processed_data_path, 'rb') as f:
            data = pickle.load(f)
        return data
    
    def _create_datasets(self) -> Tuple[MultiChannelTFTDataset, MultiChannelTFTDataset, MultiChannelTFTDataset]:
        """훈련/검증/테스트 데이터셋 생성"""
        
        # 전체 윈도우 수 계산
        total_windows = self.processed_data['total_windows']
        train_size = int(total_windows * self.train_ratio)
        val_size = int(total_windows * self.val_ratio)
        test_size = total_windows - train_size - val_size
        
        print(f"다중 채널 데이터 분할:")
        print(f"  훈련: {train_size} 윈도우")
        print(f"  검증: {val_size} 윈도우")
        print(f"  테스트: {test_size} 윈도우")
        
        # 데이터 분할을 위한 인덱스 생성
        all_windows = []
        for house_id, house_data in self.processed_data['houses'].items():
            all_windows.extend(house_data['multi_channel_windows'])
        
        # 랜덤 셔플
        np.random.seed(42)
        indices = np.random.permutation(len(all_windows))
        
        train_indices = indices[:train_size]
        val_indices = indices[train_size:train_size + val_size]
        test_indices = indices[train_size + val_size:]
        
        # 분할된 데이터 생성
        train_data = self._create_subset_data(all_windows, train_indices)
        val_data = self._create_subset_data(all_windows, val_indices)
        test_data = self._create_subset_data(all_windows, test_indices)
        
        # 데이터셋 생성
        train_dataset = MultiChannelTFTDataset(train_data, self.sequence_length, self.prediction_length)
        val_dataset = MultiChannelTFTDataset(val_data, self.sequence_length, self.prediction_length, 
                                           scaler=train_dataset.scaler, 
                                           target_scaler=train_dataset.target_scaler,
                                           channel_scalers=train_dataset.channel_scalers)
        test_dataset = MultiChannelTFTDataset(test_data, self.sequence_length, self.prediction_length,
                                            scaler=train_dataset.scaler, 
                                            target_scaler=train_dataset.target_scaler,
                                            channel_scalers=train_dataset.channel_scalers)
        
        return train_dataset, val_dataset, test_dataset
    
    def _create_subset_data(self, all_windows: List, indices: np.ndarray) -> Dict:
        """인덱스에 해당하는 윈도우들로 부분 데이터 생성"""
        subset_windows = [all_windows[i] for i in indices]
        
        subset_data = {
            'houses': {'subset': {'multi_channel_windows': subset_windows}},
            'total_windows': len(subset_windows)
        }
        
        return subset_data
    
    def _create_dataloaders(self) -> Tuple[DataLoader, DataLoader, DataLoader]:
        """데이터로더 생성"""
        train_loader = DataLoader(
            self.train_dataset,
            batch_size=self.batch_size,
            shuffle=True,
            num_workers=0
        )
        
        val_loader = DataLoader(
            self.val_dataset,
            batch_size=self.batch_size,
            shuffle=False,
            num_workers=0
        )
        
        test_loader = DataLoader(
            self.test_dataset,
            batch_size=self.batch_size,
            shuffle=False,
            num_workers=0
        )
        
        return train_loader, val_loader, test_loader
    
    def get_data_info(self) -> Dict:
        """데이터 정보 반환"""
        return {
            'total_houses': self.processed_data['summary']['total_houses'],
            'total_windows': self.processed_data['summary']['total_windows'],
            'train_size': len(self.train_dataset),
            'val_size': len(self.val_dataset),
            'test_size': len(self.test_dataset),
            'sequence_length': self.sequence_length,
            'prediction_length': self.prediction_length,
            'num_channels': self.train_dataset.features.shape[1] if len(self.train_dataset.features) > 0 else 0,
            'feature_dim': self.train_dataset.features.shape[3] if len(self.train_dataset.features) > 0 else 0,
            'static_feature_dim': self.train_dataset.static_features.shape[1] if len(self.train_dataset.static_features) > 0 else 0
        }


def main():
    """
    메인 실행 함수 - 다중 채널 데이터셋 생성 및 테스트
    """
    # 데이터 모듈 초기화
    data_module = MultiChannelTFTDataModule(
        processed_data_path="./multi_channel_processed_data.pkl",
        batch_size=16,
        sequence_length=14,
        prediction_length=7
    )
    
    # 데이터 정보 출력
    data_info = data_module.get_data_info()
    print("\n=== 다중 채널 데이터셋 정보 ===")
    for key, value in data_info.items():
        print(f"{key}: {value}")
    
    # 샘플 배치 테스트
    print("\n=== 샘플 배치 테스트 ===")
    for batch in data_module.train_loader:
        print(f"Features shape: {batch['features'].shape}")
        print(f"Targets shape: {batch['targets'].shape}")
        print(f"Static features shape: {batch['static_features'].shape}")
        break
    
    print("\n다중 채널 데이터셋 생성 완료!")


if __name__ == "__main__":
    main()
