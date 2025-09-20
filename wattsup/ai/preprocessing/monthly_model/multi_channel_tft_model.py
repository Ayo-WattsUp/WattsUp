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


# -------------------------
# Positional Encoding
# -------------------------
class PositionalEncoding(nn.Module):
    """위치 인코딩 모듈 (입력: (L, B, C, H))"""

    def __init__(self, d_model: int, max_len: int = 5000):
        super().__init__()
        self.d_model = d_model
        self.max_len = max_len

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (L, B, C, H)
        L = x.size(0)
        H = x.size(-1)

        pe = torch.zeros(L, H, device=x.device, dtype=x.dtype)
        position = torch.arange(0, L, dtype=x.dtype, device=x.device).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, H, 2, dtype=x.dtype, device=x.device) *
                             (-math.log(10000.0) / H))

        pe[:, 0::2] = torch.sin(position * div_term)
        if H % 2 == 0:
            pe[:, 1::2] = torch.cos(position * div_term)
        else:
            pe[:, 1::2] = torch.cos(position * div_term[:-1])

        # (L, H) -> (L, 1, 1, H)
        pe = pe.unsqueeze(1).unsqueeze(2)
        return x + pe


# -------------------------
# Variable Selection Network
# -------------------------
class VariableSelectionNetwork(nn.Module):
    """변수 선택 네트워크(게이트) — 여기서는 hidden_size 차원 기준으로 사용"""

    def __init__(self, input_size: int, hidden_size: int, dropout: float = 0.1):
        super().__init__()
        self.input_size = input_size
        self.hidden_size = hidden_size

        self.gate = nn.Sequential(
            nn.Linear(input_size, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_size, input_size),
            nn.Sigmoid(),
        )

        self.transform = nn.Sequential(
            nn.Linear(input_size, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout),
        )

    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # x: (B, L, input_size)
        gate_weights = self.gate(x)       # (B, L, input_size)
        transformed = self.transform(x)   # (B, L, hidden_size == input_size 가정)
        selected = gate_weights * transformed
        return selected, gate_weights


# -------------------------
# MultiChannelTemporalFusionTransformer
# -------------------------
class MultiChannelTemporalFusionTransformer(nn.Module):
    """다중 채널 Temporal Fusion Transformer 모델"""

    def __init__(
        self,
        num_channels: int = 24,
        sequence_length: int = 14,
        prediction_length: int = 7,
        feature_dim: int = 59,
        static_feature_dim: int = 51,
        hidden_size: int = 64,
        num_heads: int = 4,
        num_layers: int = 2,
        dropout: float = 0.1,
    ):
        super().__init__()

        self.num_channels = num_channels
        self.sequence_length = sequence_length
        self.prediction_length = prediction_length
        self.feature_dim = feature_dim
        self.static_feature_dim = static_feature_dim
        self.hidden_size = hidden_size

        # --- Encoders ---
        self.static_encoder = nn.Sequential(
            nn.Linear(static_feature_dim, hidden_size),
            nn.ReLU(),
            nn.Dropout(dropout),
        )
        self.channel_encoders = nn.ModuleList(
            [
                nn.Sequential(
                    nn.Linear(feature_dim, hidden_size),
                    nn.ReLU(),
                    nn.Dropout(dropout),
                )
                for _ in range(num_channels)
            ]
        )

        # --- Attention / Transformer ---
        self.channel_attention = nn.MultiheadAttention(
            embed_dim=hidden_size, num_heads=num_heads, dropout=dropout, batch_first=True
        )
        self.variable_selection = VariableSelectionNetwork(hidden_size, hidden_size, dropout)
        self.pos_encoding = PositionalEncoding(hidden_size, sequence_length)

        enc_layer = nn.TransformerEncoderLayer(
            d_model=hidden_size,
            nhead=num_heads,
            dim_feedforward=hidden_size * 4,
            dropout=dropout,
            batch_first=True,
        )
        self.transformer_encoder = nn.TransformerEncoder(enc_layer, num_layers=num_layers)

        self.attention_weights = nn.MultiheadAttention(
            embed_dim=hidden_size, num_heads=num_heads, dropout=dropout, batch_first=True
        )

        self.output_layers = nn.ModuleList(
            [
                nn.Sequential(
                    nn.Linear(hidden_size, hidden_size // 2),
                    nn.ReLU(),
                    nn.Dropout(dropout),
                    nn.Linear(hidden_size // 2, prediction_length),
                )
                for _ in range(num_channels)
            ]
        )

        self.static_attention = nn.MultiheadAttention(
            embed_dim=hidden_size, num_heads=num_heads, dropout=dropout, batch_first=True
        )

        # ---- 어텐션 캡처 상태 ----
        self.capture_attn = False
        self.attn_cache = {"channel": [], "temporal": [], "variable": []}

    # 캡처 on/off 스위치
    def enable_attention_capture(self, flag: bool = True, reset: bool = True):
        self.capture_attn = flag
        if reset:
            self.attn_cache = {"channel": [], "temporal": [], "variable": []}

    # PyTorch 버전에 따라 attn_w shape가 (B, H, N, S) 또는 (B*H, N, S)일 수 있어 안전 변환
    @staticmethod
    def _normalize_attn_weights(attn_w: torch.Tensor, B: int, heads: int) -> torch.Tensor:
        # 목표: (B, heads, N, S)
        if attn_w.dim() == 4:
            # (B, heads, N, S) 이미 정상
            return attn_w
        elif attn_w.dim() == 3:
            # (B*heads, N, S)
            N, S = attn_w.shape[-2], attn_w.shape[-1]
            return attn_w.reshape(B, heads, N, S)
        else:
            # 예상 외: 그대로 반환(상위에서 예외 처리하거나 로그)
            return attn_w

    def forward(self, features: torch.Tensor, static_features: torch.Tensor) -> torch.Tensor:
        """
        features:        (B, C, L, D)
        static_features: (B, S)
        return:          (B, C, prediction_length)
        """
        B, C, L, _ = features.shape
        H = self.hidden_size
        h_chan = self.channel_attention.num_heads
        h_temp = self.attention_weights.num_heads

        # ---------- 0) Static encode ----------
        static_encoded = self.static_encoder(static_features)           # (B, H)
        static_encoded = static_encoded.unsqueeze(1).unsqueeze(2)       # (B, 1, 1, H)
        static_encoded = static_encoded.expand(-1, C, L, -1)            # (B, C, L, H)

        # ---------- 1) Channel-wise encode ----------
        channel_encoded = []
        for i in range(C):
            ch = features[:, i, :, :]                                   # (B, L, D)
            enc = self.channel_encoders[i](ch)                          # (B, L, H)
            channel_encoded.append(enc)
        channel_encoded = torch.stack(channel_encoded, dim=1)           # (B, C, L, H)

        # ---------- 2) Fuse with static ----------
        fused = channel_encoded + static_encoded                        # (B, C, L, H)

        # ---------- 3) Channel attention per timestep ----------
        # (B, C, L, H) -> (B, L, C, H)
        x = fused.transpose(1, 2)                                       # (B, L, C, H)

        attended_ts = []
        ch_attn_ws = []  # 캡처용
        for t in range(L):
            qkv = x[:, t, :, :]                                         # (B, C, H)
            attn_out, attn_w = self.channel_attention(
                qkv, qkv, qkv, need_weights=True, average_attn_weights=False
            )  # attn_w: (B, heads, C, C) 또는 (B*heads, C, C)
            attended_ts.append(attn_out)
            if self.capture_attn:
                attn_w = self._normalize_attn_weights(attn_w.detach(), B, h_chan)
                ch_attn_ws.append(attn_w.cpu())

        attended = torch.stack(attended_ts, dim=1)                      # (B, L, C, H)

        if self.capture_attn and ch_attn_ws:
            # list(L) -> (L, B, heads, C, C) -> (B, L, heads, C, C)
            ch = torch.stack(ch_attn_ws, dim=0).permute(1, 0, 2, 3, 4)
            self.attn_cache["channel"].append(ch)

        # ---------- 4) Variable selection (per-channel) ----------
        vsn_gate_per_c = []
        selected_list = []
        for c in range(C):
            ch = attended[:, :, c, :]                                   # (B, L, H)
            selected, gate = self.variable_selection(ch)                 # both: (B, L, H)
            selected_list.append(selected)
            if self.capture_attn:
                vsn_gate_per_c.append(gate.detach().cpu())
        selected = torch.stack(selected_list, dim=1)                    # (B, C, L, H)

        if self.capture_attn and vsn_gate_per_c:
            vsn_w = torch.stack(vsn_gate_per_c, dim=1)                  # (B, C, L, H)
            self.attn_cache["variable"].append(vsn_w)

        # ---------- 5) Positional encoding + Transformer ----------
        x = selected.transpose(1, 2)                                    # (B, L, C, H)
        x = x.transpose(0, 1)                                           # (L, B, C, H)
        x = self.pos_encoding(x)                                        # (L, B, C, H)
        x = x.transpose(0, 1).transpose(1, 2)                           # (B, C, L, H)

        enc_list = []
        tm_attn_per_c = []
        for c in range(C):
            ch = x[:, c, :, :]                                          # (B, L, H)
            enc = self.transformer_encoder(ch)                          # (B, L, H)

            # 별도 temporal MHA로 가시적 어텐션
            attn_out, attn_w = self.attention_weights(
                enc, enc, enc, need_weights=True, average_attn_weights=False
            )  # attn_w: (B, heads, L, L) 또는 (B*heads, L, L)

            enc_list.append(attn_out)
            if self.capture_attn:
                attn_w = self._normalize_attn_weights(attn_w.detach(), B, h_temp)
                tm_attn_per_c.append(attn_w.cpu())

        enc = torch.stack(enc_list, dim=1)                              # (B, C, L, H)

        if self.capture_attn and tm_attn_per_c:
            # list(C) -> (C, B, heads, L, L) -> (B, C, heads, L, L)
            tm = torch.stack(tm_attn_per_c, dim=0).permute(1, 0, 2, 3, 4)
            self.attn_cache["temporal"].append(tm)

        # ---------- 6) Pooling & Output ----------
        pooled = enc.mean(dim=2)                                        # (B, C, H)
        outs = []
        for c in range(C):
            outs.append(self.output_layers[c](pooled[:, c, :]))         # (B, pred_len)
        outs = torch.stack(outs, dim=1)                                 # (B, C, pred_len)

        return outs


# -------------------------
# Trainer (원본 유지)
# -------------------------
class MultiChannelTFTTrainer:
    """다중 채널 TFT 모델 훈련 클래스"""

    def __init__(
        self,
        model: MultiChannelTemporalFusionTransformer,
        train_loader,
        val_loader,
        learning_rate: float = 0.001,
        device: str = "cpu",
    ):
        self.model = model.to(device)
        self.train_loader = train_loader
        self.val_loader = val_loader
        self.device = device

        self.optimizer = torch.optim.Adam(model.parameters(), lr=learning_rate)
        self.criterion = nn.MSELoss()
        self.scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
            self.optimizer, mode="min", factor=0.5, patience=10
        )

        self.train_losses = []
        self.val_losses = []
        self.best_val_loss = float("inf")

    def train_epoch(self, epoch: int = 0, total_epochs: int = 0) -> float:
        self.model.train()
        total_loss = 0.0
        num_batches = 0
        total_batches = len(self.train_loader)

        print(f"  에포크 {epoch+1}/{total_epochs} 훈련 시작 (총 {total_batches} 배치)")
        for batch_idx, batch in enumerate(self.train_loader):
            features = batch["features"].to(self.device)
            targets = batch["targets"].to(self.device)
            static_features = batch["static_features"].to(self.device)

            self.optimizer.zero_grad()
            predictions = self.model(features, static_features)
            loss = self.criterion(predictions, targets)

            loss.backward()
            torch.nn.utils.clip_grad_norm_(self.model.parameters(), max_norm=1.0)
            self.optimizer.step()

            total_loss += loss.item()
            num_batches += 1

            if (batch_idx + 1) % max(1, total_batches // 10) == 0 or (batch_idx + 1) == total_batches:
                progress = (batch_idx + 1) / total_batches * 100
                avg_loss = total_loss / num_batches
                print(f"    배치 {batch_idx+1}/{total_batches} ({progress:.1f}%) - 평균 손실: {avg_loss:.6f}")

        avg_epoch_loss = total_loss / num_batches
        print(f"  에포크 {epoch+1} 훈련 완료 - 평균 손실: {avg_epoch_loss:.6f}")
        return avg_epoch_loss

    def validate(self, epoch: int = 0) -> float:
        self.model.eval()
        total_loss = 0.0
        num_batches = 0
        total_batches = len(self.val_loader)

        print(f"  에포크 {epoch+1} 검증 시작 (총 {total_batches} 배치)")
        with torch.no_grad():
            for batch_idx, batch in enumerate(self.val_loader):
                features = batch["features"].to(self.device)
                targets = batch["targets"].to(self.device)
                static_features = batch["static_features"].to(self.device)

                predictions = self.model(features, static_features)
                loss = self.criterion(predictions, targets)

                total_loss += loss.item()
                num_batches += 1

                if (batch_idx + 1) % max(1, total_batches // 4) == 0 or (batch_idx + 1) == total_batches:
                    progress = (batch_idx + 1) / total_batches * 100
                    avg_loss = total_loss / num_batches
                    print(f"    검증 배치 {batch_idx+1}/{total_batches} ({progress:.1f}%) - 평균 손실: {avg_loss:.6f}")

        avg_val_loss = total_loss / num_batches
        print(f"  에포크 {epoch+1} 검증 완료 - 평균 손실: {avg_val_loss:.6f}")
        return avg_val_loss

    def train(self, num_epochs: int = 100, patience: int = 20) -> Dict:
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

            train_loss = self.train_epoch(epoch, num_epochs)
            self.train_losses.append(train_loss)

            val_loss = self.validate(epoch)
            self.val_losses.append(val_loss)

            old_lr = self.optimizer.param_groups[0]["lr"]
            self.scheduler.step(val_loss)
            new_lr = self.optimizer.param_groups[0]["lr"]

            improved = False
            if val_loss < self.best_val_loss:
                self.best_val_loss = val_loss
                best_model_state = self.model.state_dict().copy()
                patience_counter = 0
                improved = True
            else:
                patience_counter += 1

            epoch_time = time.time() - epoch_start_time
            total_time = time.time() - start_time

            print(f"\n📊 에포크 {epoch+1}/{num_epochs} 완료:")
            print(f"  훈련 손실: {train_loss:.6f}")
            print(f"  검증 손실: {val_loss:.6f}")
            print(f"  최고 검증 손실: {self.best_val_loss:.6f}")
            print(f"  학습률: {old_lr:.6f} → {new_lr:.6f}")
            print(f"  개선: {'✅' if improved else '❌'}")
            print(f"  인내심 카운터: {patience_counter}/{patience}")
            print(f"  에포크 시간: {epoch_time:.2f}초")
            print(f"  총 경과 시간: {total_time:.2f}초")

            if epoch > 0:
                avg_epoch_time = total_time / (epoch + 1)
                remaining_epochs = num_epochs - (epoch + 1)
                estimated_remaining_time = avg_epoch_time * remaining_epochs
                print(f"  예상 남은 시간: {estimated_remaining_time:.2f}초")

            print("=" * 80)

            if patience_counter >= patience:
                print(f"🛑 조기 종료: {patience} 에포크 동안 개선되지 않음")
                break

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
            "train_losses": self.train_losses,
            "val_losses": self.val_losses,
            "best_val_loss": self.best_val_loss,
            "total_epochs": epoch + 1,
            "training_time": total_training_time,
        }

    def predict(self, test_loader) -> Tuple[np.ndarray, np.ndarray]:
        self.model.eval()
        predictions = []
        targets = []

        with torch.no_grad():
            for batch in test_loader:
                features = batch["features"].to(self.device)
                target = batch["targets"].to(self.device)
                static_features = batch["static_features"].to(self.device)

                pred = self.model(features, static_features)
                predictions.extend(pred.cpu().numpy())
                targets.extend(target.cpu().numpy())

        return np.array(predictions), np.array(targets)

    def save_model(self, path: str):
        torch.save(
            {
                "model_state_dict": self.model.state_dict(),
                "optimizer_state_dict": self.optimizer.state_dict(),
                "train_losses": self.train_losses,
                "val_losses": self.val_losses,
                "best_val_loss": self.best_val_loss,
            },
            path,
        )
        print(f"다중 채널 TFT 모델이 저장되었습니다: {path}")

    def load_model(self, path: str):
        checkpoint = torch.load(path, map_location=self.device)
        self.model.load_state_dict(checkpoint["model_state_dict"])
        self.optimizer.load_state_dict(checkpoint["optimizer_state_dict"])
        self.train_losses = checkpoint["train_losses"]
        self.val_losses = checkpoint["val_losses"]
        self.best_val_loss = checkpoint["best_val_loss"]
        print(f"다중 채널 TFT 모델이 로드되었습니다: {path}")


# -------------------------
# Quick shape test
# -------------------------
def main():
    print("다중 채널 TFT 모델 테스트")

    num_channels = 3
    sequence_length = 14
    prediction_length = 30
    feature_dim = 58
    static_feature_dim = 26
    hidden_size = 64
    num_heads = 4
    num_layers = 2

    model = MultiChannelTemporalFusionTransformer(
        num_channels=num_channels,
        sequence_length=sequence_length,
        prediction_length=prediction_length,
        feature_dim=feature_dim,
        static_feature_dim=static_feature_dim,
        hidden_size=hidden_size,
        num_heads=num_heads,
        num_layers=num_layers,
        dropout=0.1,
    )

    batch_size = 4
    features = torch.randn(batch_size, num_channels, sequence_length, feature_dim)
    static_features = torch.randn(batch_size, static_feature_dim)

    with torch.no_grad():
        output = model(features, static_features)
        print(f"입력 shape: {features.shape}")
        print(f"정적 특성 shape: {static_features.shape}")
        print(f"출력 shape: {output.shape}")
        print(f"예상 출력 shape: ({batch_size}, {num_channels}, {prediction_length})")

    print("다중 채널 TFT 모델 테스트 완료!")


if __name__ == "__main__":
    main()
