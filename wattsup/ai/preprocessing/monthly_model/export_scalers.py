# export_scalers.py
import os
import pickle
from multi_channel_dataset import MultiChannelTFTDataModule

PROCESSED_DATA_PATH = "./processed_multi_channel_data.pkl"  # 학습 때 썼던 경로
SEQUENCE_LENGTH = 14                                        # 학습과 동일
PREDICTION_LENGTH = 7                                       # 학습과 동일(중요!)
SAVE_DIR = "./models"
SCALER_FILE = os.path.join(SAVE_DIR, "scalers.pkl")

def main():
    os.makedirs(SAVE_DIR, exist_ok=True)

    # 데이터 모듈만 띄워서 (학습 없이) train_dataset에 들어있는 스케일러들을 얻는다
    dm = MultiChannelTFTDataModule(
        processed_data_path=PROCESSED_DATA_PATH,
        batch_size=16,                 # 아무 값이나 OK (학습 안 함)
        sequence_length=SEQUENCE_LENGTH,
        prediction_length=PREDICTION_LENGTH,
        train_ratio=0.7,
        val_ratio=0.15,
        test_ratio=0.15,
    )

    train_ds = dm.train_dataset
    scalers = {
        "feature_scaler": train_ds.scaler,              # 입력 59D 표준화
        "target_scaler":  train_ds.target_scaler,       # 타깃 표준화(채널공통)
        "channel_scalers": train_ds.channel_scalers,    # 채널별 스케일러(없으면 None)
    }

    with open(SCALER_FILE, "wb") as f:
        pickle.dump(scalers, f)

    print(f"✅ scalers saved to: {SCALER_FILE}")
    # 빠른 확인
    fs = scalers["feature_scaler"]
    ts = scalers["target_scaler"]
    print("feature_scaler: fitted =", hasattr(fs, "mean_"))
    print("target_scaler:  fitted =", (scalers["channel_scalers"] is not None) or hasattr(ts, "mean_"))

if __name__ == "__main__":
    main()
