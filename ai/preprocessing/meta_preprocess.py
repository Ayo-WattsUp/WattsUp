# 메타데이터 재구성
import os
import json
from pathlib import Path

# 유지할 meta 키
META_KEEP_KEYS = [
    "filename",
    "id",
    "date",
    "house_type",
    "type",
    "name",
    "power_consumption",
    "brand",
    "energy_efficiency",
    "temperature",
    "windchill",
    "humidity",
    "extra_appliances",
    "members",
    "income",
]

def filter_meta_json(src_path: Path, dst_path: Path):
    """한 개의 JSON 파일을 읽어서 meta를 필터링한 후 저장"""
    with src_path.open("r", encoding="utf-8") as f:
        doc = json.load(f)

    meta = doc.get("meta", {})
    labels = doc.get("labels", {})

    # 화이트리스트 필터링
    filtered_meta = {k: meta[k] for k in META_KEEP_KEYS if k in meta}

    new_doc = {
        "meta": filtered_meta,
        "labels": labels
    }

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with dst_path.open("w", encoding="utf-8") as f:
        json.dump(new_doc, f, ensure_ascii=False, indent=4)


def process_all(input_root: str, output_root: str):
    """입력 폴더 아래의 모든 json 파일을 순회하며 변환"""
    input_root = Path(input_root)
    output_root = Path(output_root)

    for src in input_root.rglob("*.json"):
        rel = src.relative_to(input_root)     # 상대경로 유지
        dst = output_root / rel               # 출력 경로
        filter_meta_json(src, dst)


# 사용 예시
if __name__ == "__main__":
    process_all(
        input_root="Training/02.라벨링데이터/TL",   # 원본 JSON들이 있는 폴더
        output_root="processed_meta"              # 변환된 JSON을 저장할 폴더
    )
