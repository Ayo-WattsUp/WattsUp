import os
import torch
import torch.nn as nn
import torch.nn.functional as F
import numpy as np
from typing import Dict, List, Tuple, Optional
import math
import time

# GPU device 4 설정 (공용 서버용)
os.environ['CUDA_VISIBLE_DEVICES'] = '4'

class PositionalEncoding(nn.Module):
    """위치 인코딩 모듈"""
    
    def __init__(self, d_model: int, max_len: int = 5000):
        super().__init__()
        self.d_model = d_model
        self.max_len = max_len
        # 동적 생성으로 변경하므로 사전 계산된 pe는 제거
    
    def forward(self, x):
        # 입력 텐서의 크기에 맞게 위치 인코딩을 동적으로 생성
        seq_len = x.size(0)
        d_model = x.size(-1)
        
        # 동적으로 위치 인코딩 생성
        pe = torch.zeros(seq_len, d_model, device=x.device, dtype=x.dtype)
        position = torch.arange(0, seq_len, dtype=torch.float, device=x.device).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, d_model, 2, dtype=torch.float, device=x.device) * 
                           (-math.log(10000.0) / d_model))
        
        pe[:, 0::2] = torch.sin(position * div_term)
        if d_model % 2 == 0:
            pe[:, 1::2] = torch.cos(position * div_term)
        else:
            pe[:, 1::2] = torch.cos(position * div_term[:-1])
        
        # 입력 텐서의 차원에 맞게 위치 인코딩을 확장
        # x shape: (seq_len, batch_size, num_channels, d_model)
        # pe shape: (seq_len, d_model) -> (seq_len, 1, 1, d_model)
        pe = pe.unsqueeze(1).unsqueeze(2)  # (seq_len, 1, 1, d_model)
        
        return x + pe

class VariableSelectionNetwork(nn.Module):
    """변수 선택 네트워크"""
    
    def __init__(self, input_size: int, hidden_size: int, dropout: float = 0.1):
        super().__init__()
        self.input_size = input_size
        self.hidden_size = hidden_size
        
        self.gate = nn.Sequential(
            nn.Linear(input_size, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_size, input_size),
            nn.Sigmoid()
        )
        
        self.transform = nn.Sequential(
            nn.Linear(input_size, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout)
        )
    
    def forward(self, x):
        # x shape: (batch_size, seq_len, input_size)
        gate_weights = self.gate(x)
        transformed = self.transform(x)
        
        # 가중치를 적용한 변수 선택
        selected = gate_weights * transformed
        
        return selected, gate_weights

class MultiChannelTemporalFusionTransformer(nn.Module):
    """다중 채널 Temporal Fusion Transformer 모델"""
    
    def __init__(self,
                 num_channels: int = 24,  # 채널 수 (고정)
                 sequence_length: int = 14,
                         prediction_length: int = 7,
                 feature_dim: int = 59,  # 7개 기본 + 24개 시간대별 + 3개 기상 + 1개 가동시간 + 24개 가동패턴
                 static_feature_dim: int = 51,  # 3개 기본 + 24개 채널 + 24개 가전기기 카테고리
                 hidden_size: int = 64,
                 num_heads: int = 4,
                 num_layers: int = 2,
                 dropout: float = 0.1):
        super().__init__()
        
        self.num_channels = num_channels
        self.sequence_length = sequence_length
        self.prediction_length = prediction_length
        self.feature_dim = feature_dim
        self.static_feature_dim = static_feature_dim
        self.hidden_size = hidden_size
        
        # 정적 특성 처리
        self.static_encoder = nn.Sequential(
            nn.Linear(static_feature_dim, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout)
        )
        
        # 시계열 특성 처리 (채널별)
        self.channel_encoders = nn.ModuleList([
            nn.Sequential(
                nn.Linear(feature_dim, hidden_size),
                nn.ReLU(),
                nn.Dropout(dropout)
            ) for _ in range(num_channels)
        ])
        
        # 채널 간 상호작용을 위한 어텐션
        self.channel_attention = nn.MultiheadAttention(
            embed_dim=hidden_size,
            num_heads=num_heads,
            dropout=dropout,
            batch_first=True
        )
        
        # 변수 선택 네트워크
        self.variable_selection = VariableSelectionNetwork(
            hidden_size, hidden_size, dropout
        )
        
        # 위치 인코딩
        self.pos_encoding = PositionalEncoding(hidden_size, sequence_length)
        
        # Transformer 인코더
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=hidden_size,
            nhead=num_heads,
            dim_feedforward=hidden_size * 4,
            dropout=dropout,
            batch_first=True
        )
        self.transformer_encoder = nn.TransformerEncoder(
            encoder_layer, num_layers=num_layers
        )
        
        # 어텐션 기반 변수 선택
        self.attention_weights = nn.MultiheadAttention(
            embed_dim=hidden_size,
            num_heads=num_heads,
            dropout=dropout,
            batch_first=True
        )
        
        # 출력 레이어 (채널별)
        self.output_layers = nn.ModuleList([
            nn.Sequential(
                nn.Linear(hidden_size, hidden_size // 2),
                nn.ReLU(),
                nn.Dropout(dropout),
                nn.Linear(hidden_size // 2, prediction_length)
            ) for _ in range(num_channels)
        ])
        
        # 정적 특성과 시계열 특성 결합을 위한 어텐션
        self.static_attention = nn.MultiheadAttention(
            embed_dim=hidden_size,
            num_heads=num_heads,
            dropout=dropout,
            batch_first=True
        )
    
    def forward(self, features: torch.Tensor, static_features: torch.Tensor) -> torch.Tensor:
        """
        Args:
            features: 시계열 특성 (batch_size, num_channels, seq_len, feature_dim)
            static_features: 정적 특성 (batch_size, static_feature_dim)
        
        Returns:
            예측값 (batch_size, num_channels, prediction_length)
        """
        batch_size, num_channels, seq_len, _ = features.shape
        
        # 정적 특성 인코딩
        static_encoded = self.static_encoder(static_features)  # (batch_size, hidden_size)
        static_encoded = static_encoded.unsqueeze(1).unsqueeze(2).expand(-1, num_channels, seq_len, -1)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # 채널별 시계열 특성 인코딩
        channel_encoded = []
        for i in range(num_channels):
            channel_feat = features[:, i, :, :]  # (batch_size, seq_len, feature_dim)
            channel_enc = self.channel_encoders[i](channel_feat)  # (batch_size, seq_len, hidden_size)
            channel_encoded.append(channel_enc)
        
        # 채널별 인코딩된 특성을 스택
        channel_encoded = torch.stack(channel_encoded, dim=1)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # 정적 특성과 시계열 특성 결합
        combined_features = channel_encoded + static_encoded
        
        # 채널 간 상호작용을 위한 어텐션
        # (batch_size, num_channels, seq_len, hidden_size) -> (batch_size, seq_len, num_channels, hidden_size)
        combined_features = combined_features.transpose(1, 2)
        batch_size, seq_len, num_channels, hidden_size = combined_features.shape
        
        # 각 시간 스텝에서 채널 간 어텐션 적용
        attended_features = []
        for t in range(seq_len):
            time_step_features = combined_features[:, t, :, :]  # (batch_size, num_channels, hidden_size)
            attended, _ = self.channel_attention(time_step_features, time_step_features, time_step_features)
            attended_features.append(attended)
        
        # 어텐션 결과를 다시 스택
        attended_features = torch.stack(attended_features, dim=1)  # (batch_size, seq_len, num_channels, hidden_size)
        
        # 변수 선택
        selected_features = []
        for c in range(num_channels):
            channel_feat = attended_features[:, :, c, :]  # (batch_size, seq_len, hidden_size)
            selected, _ = self.variable_selection(channel_feat)
            selected_features.append(selected)
        
        selected_features = torch.stack(selected_features, dim=1)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # 위치 인코딩 추가
        selected_features = selected_features.transpose(1, 2)  # (batch_size, seq_len, num_channels, hidden_size)
        selected_features = selected_features.transpose(0, 1)  # (seq_len, batch_size, num_channels, hidden_size)
        selected_features = self.pos_encoding(selected_features)
        selected_features = selected_features.transpose(0, 1)  # (batch_size, seq_len, num_channels, hidden_size)
        selected_features = selected_features.transpose(1, 2)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # Transformer 인코더 (채널별로 적용)
        encoded_features = []
        for c in range(num_channels):
            channel_feat = selected_features[:, c, :, :]  # (batch_size, seq_len, hidden_size)
            encoded = self.transformer_encoder(channel_feat)
            encoded_features.append(encoded)
        
        encoded_features = torch.stack(encoded_features, dim=1)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # 어텐션 기반 변수 선택
        attended_encoded = []
        for c in range(num_channels):
            channel_feat = encoded_features[:, c, :, :]  # (batch_size, seq_len, hidden_size)
            attended, _ = self.attention_weights(channel_feat, channel_feat, channel_feat)
            attended_encoded.append(attended)
        
        attended_encoded = torch.stack(attended_encoded, dim=1)  # (batch_size, num_channels, seq_len, hidden_size)
        
        # 글로벌 평균 풀링
        pooled = attended_encoded.mean(dim=2)  # (batch_size, num_channels, hidden_size)
        
        # 출력 예측 (채널별)
        outputs = []
        for c in range(num_channels):
            channel_pooled = pooled[:, c, :]  # (batch_size, hidden_size)
            output = self.output_layers[c](channel_pooled)  # (batch_size, prediction_length)
            outputs.append(output)
        
        outputs = torch.stack(outputs, dim=1)  # (batch_size, num_channels, prediction_length)
        
        return outputs

class MultiChannelTFTTrainer:
    """다중 채널 TFT 모델 훈련 클래스"""
    
    def __init__(self,
                 model: MultiChannelTemporalFusionTransformer,
                 train_loader,
                 val_loader,
                 learning_rate: float = 0.001,
                 device: str = 'cpu'):
        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.device = device
        
        # 옵티마이저와 손실 함수
        self.optimizer = torch.optim.Adam(model.parameters(), lr=learning_rate)
        self.criterion = nn.MSELoss()
        self.scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
            self.optimizer, mode='min', factor=0.5, patience=10
        )
        
        # 훈련 기록
        self.train_losses = []
        self.val_losses = []
        self.best_val_loss = float('inf')
    
    def train_epoch(self, epoch: int = 0, total_epochs: int = 0) -> float:
        """한 에포크 훈련"""
        self.model.train()
        total_loss = 0.0
        num_batches = 0
        total_batches = len(self.train_loader)
        
        print(f"  에포크 {epoch+1}/{total_epochs} 훈련 시작 (총 {total_batches} 배치)")
        
        for batch_idx, batch in enumerate(self.train_loader):
            features = batch['features'].to(self.device)
            targets = batch['targets'].to(self.device)
            static_features = batch['static_features'].to(self.device)
            
            # 순전파
            self.optimizer.zero_grad()
            predictions = self.model(features, static_features)
            
            # 손실 계산
            loss = self.criterion(predictions, targets)
            
            # 역전파
            loss.backward()
            torch.nn.utils.clip_grad_norm_(self.model.parameters(), max_norm=1.0)
            self.optimizer.step()
            
            total_loss += loss.item()
            num_batches += 1
            
            # 배치별 진행 상황 출력 (10% 간격)
            if (batch_idx + 1) % max(1, total_batches // 10) == 0 or (batch_idx + 1) == total_batches:
                progress = (batch_idx + 1) / total_batches * 100
                avg_loss = total_loss / num_batches
                print(f"    배치 {batch_idx+1}/{total_batches} ({progress:.1f}%) - 평균 손실: {avg_loss:.6f}")
        
        avg_epoch_loss = total_loss / num_batches
        print(f"  에포크 {epoch+1} 훈련 완료 - 평균 손실: {avg_epoch_loss:.6f}")
        
        return avg_epoch_loss
    
    def validate(self, epoch: int = 0) -> float:
        """검증"""
        self.model.eval()
        total_loss = 0.0
        num_batches = 0
        total_batches = len(self.val_loader)
        
        print(f"  에포크 {epoch+1} 검증 시작 (총 {total_batches} 배치)")
        
        with torch.no_grad():
            for batch_idx, batch in enumerate(self.val_loader):
                features = batch['features'].to(self.device)
                targets = batch['targets'].to(self.device)
                static_features = batch['static_features'].to(self.device)
                
                predictions = self.model(features, static_features)
                loss = self.criterion(predictions, targets)
                
                total_loss += loss.item()
                num_batches += 1
                
                # 검증 진행 상황 출력 (25% 간격)
                if (batch_idx + 1) % max(1, total_batches // 4) == 0 or (batch_idx + 1) == total_batches:
                    progress = (batch_idx + 1) / total_batches * 100
                    avg_loss = total_loss / num_batches
                    print(f"    검증 배치 {batch_idx+1}/{total_batches} ({progress:.1f}%) - 평균 손실: {avg_loss:.6f}")
        
        avg_val_loss = total_loss / num_batches
        print(f"  에포크 {epoch+1} 검증 완료 - 평균 손실: {avg_val_loss:.6f}")
        
        return avg_val_loss
    
    def train(self, num_epochs: int = 100, patience: int = 20) -> Dict:
        """모델 훈련"""
        print(f"다중 채널 TFT 모델 훈련 시작 (장치: {self.device})")
        print(f"총 에포크: {num_epochs}, 조기 종료 인내심: {patience}")
        print(f"훈련 배치 수: {len(self.train_loader)}, 검증 배치 수: {len(self.val_loader)}")
        print(f"현재 학습률: {self.optimizer.param_groups[0]['lr']:.6f}")
        print("=" * 80)
        
        best_model_state = None
        patience_counter = 0
        start_time = time.time()
        
        for epoch in range(num_epochs):
            epoch_start_time = time.time()
            
            # 훈련
            train_loss = self.train_epoch(epoch, num_epochs)
            self.train_losses.append(train_loss)
            
            # 검증
            val_loss = self.validate(epoch)
            self.val_losses.append(val_loss)
            
            # 학습률 스케줄링
            old_lr = self.optimizer.param_groups[0]['lr']
            self.scheduler.step(val_loss)
            new_lr = self.optimizer.param_groups[0]['lr']
            
            # 최고 모델 저장
            improved = False
            if val_loss < self.best_val_loss:
                self.best_val_loss = val_loss
                best_model_state = self.model.state_dict().copy()
                patience_counter = 0
                improved = True
            else:
                patience_counter += 1
            
            # 에포크 시간 계산
            epoch_time = time.time() - epoch_start_time
            total_time = time.time() - start_time
            
            # 상세한 진행 상황 출력
            print(f"\n📊 에포크 {epoch+1}/{num_epochs} 완료:")
            print(f"  훈련 손실: {train_loss:.6f}")
            print(f"  검증 손실: {val_loss:.6f}")
            print(f"  최고 검증 손실: {self.best_val_loss:.6f}")
            print(f"  학습률: {old_lr:.6f} → {new_lr:.6f}")
            print(f"  개선: {'✅' if improved else '❌'}")
            print(f"  인내심 카운터: {patience_counter}/{patience}")
            print(f"  에포크 시간: {epoch_time:.2f}초")
            print(f"  총 경과 시간: {total_time:.2f}초")
            
            # 예상 남은 시간 계산
            if epoch > 0:
                avg_epoch_time = total_time / (epoch + 1)
                remaining_epochs = num_epochs - (epoch + 1)
                estimated_remaining_time = avg_epoch_time * remaining_epochs
                print(f"  예상 남은 시간: {estimated_remaining_time:.2f}초")
            
            print("=" * 80)
            
            # 조기 종료
            if patience_counter >= patience:
                print(f"🛑 조기 종료: {patience} 에포크 동안 개선되지 않음")
                break
        
        # 최고 모델 복원
        if best_model_state is not None:
            self.model.load_state_dict(best_model_state)
            print("✅ 최고 모델로 복원 완료")
        
        total_training_time = time.time() - start_time
        print(f"\n🎉 훈련 완료!")
        print(f"  총 훈련 시간: {total_training_time:.2f}초 ({total_training_time/60:.2f}분)")
        print(f"  완료된 에포크: {epoch + 1}/{num_epochs}")
        print(f"  최고 검증 손실: {self.best_val_loss:.6f}")
        print(f"  최종 훈련 손실: {self.train_losses[-1]:.6f}")
        print(f"  최종 검증 손실: {self.val_losses[-1]:.6f}")
        
        return {
            'train_losses': self.train_losses,
            'val_losses': self.val_losses,
            'best_val_loss': self.best_val_loss,
            'total_epochs': epoch + 1,
            'training_time': total_training_time
        }
    
    def predict(self, test_loader) -> Tuple[np.ndarray, np.ndarray]:
        """예측 수행"""
        self.model.eval()
        predictions = []
        targets = []
        
        with torch.no_grad():
            for batch in test_loader:
                features = batch['features'].to(self.device)
                target = batch['targets'].to(self.device)
                static_features = batch['static_features'].to(self.device)
                
                pred = self.model(features, static_features)
                
                predictions.extend(pred.cpu().numpy())
                targets.extend(target.cpu().numpy())
        
        return np.array(predictions), np.array(targets)
    
    def save_model(self, path: str):
        """모델 저장"""
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'optimizer_state_dict': self.optimizer.state_dict(),
            'train_losses': self.train_losses,
            'val_losses': self.val_losses,
            'best_val_loss': self.best_val_loss
        }, path)
        print(f"다중 채널 TFT 모델이 저장되었습니다: {path}")
    
    def load_model(self, path: str):
        """모델 로드"""
        checkpoint = torch.load(path, map_location=self.device)
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.optimizer.load_state_dict(checkpoint['optimizer_state_dict'])
        self.train_losses = checkpoint['train_losses']
        self.val_losses = checkpoint['val_losses']
        self.best_val_loss = checkpoint['best_val_loss']
        print(f"다중 채널 TFT 모델이 로드되었습니다: {path}")


def main():
    """메인 실행 함수 - 다중 채널 TFT 모델 테스트"""
    print("다중 채널 TFT 모델 테스트")
    
    # 모델 파라미터
    num_channels = 3
    sequence_length = 14
    prediction_length = 30
    feature_dim = 58
    static_feature_dim = 26
    hidden_size = 64
    num_heads = 4
    num_layers = 2
    
    # 모델 초기화
    model = MultiChannelTemporalFusionTransformer(
        num_channels=num_channels,
        sequence_length=sequence_length,
        prediction_length=prediction_length,
        feature_dim=feature_dim,
        static_feature_dim=static_feature_dim,
        hidden_size=hidden_size,
        num_heads=num_heads,
        num_layers=num_layers,
        dropout=0.1
    )
    
    # 테스트 데이터 생성
    batch_size = 4
    features = torch.randn(batch_size, num_channels, sequence_length, feature_dim)
    static_features = torch.randn(batch_size, static_feature_dim)
    
    # 모델 테스트
    with torch.no_grad():
        output = model(features, static_features)
        print(f"입력 shape: {features.shape}")
        print(f"정적 특성 shape: {static_features.shape}")
        print(f"출력 shape: {output.shape}")
        print(f"예상 출력 shape: ({batch_size}, {num_channels}, {prediction_length})")
    
    print("다중 채널 TFT 모델 테스트 완료!")


if __name__ == "__main__":
    main()
