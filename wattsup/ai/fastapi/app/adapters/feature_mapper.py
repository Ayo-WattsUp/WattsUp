# feature_mapper.py
from __future__ import annotations
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
import numpy as np
from datetime import datetime

# -------------------------------
# 채널-가전 매핑 (기존 유지)
# -------------------------------
CHANNEL_APPLIANCE_MAPPING = {
    'ch01': '메인분전반',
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

HOUSE_TYPE_MAPPING = {0: 0, 1: 1, 2: 2}

def _safe_float(x, default=0.0) -> float:
    try:
        if x is None or x == '' or x == 'unknown':
            return default
        return float(x)
    except Exception:
        return default

# -------------------------------
# (NEW) 기기명 → Type 매핑 규칙
#   - 이미지 표를 바탕으로 키워드 매핑
#   - 필요시 목록만 편집하면 됨
# -------------------------------

# 데이터 표시값 정하고 수정
TYPE_KEYWORDS = {
    1: [  # Type1
        "TV",  "전기포트",  "선풍기"
    ],
    2: [  # Type2
        "의류건조기", "건조기", "전기밥솥", "밥솥",
        "식기세척기", "세척기", "세탁기",
        "헤어드라이어", "헤어드라이기", "드라이어", "드라이기",
        "에어프라이어", "진공청소기", "청소기",
        "전자레인지", "전자렌지", "레인지"
    ],
    3: [  # Type3
        "에어컨", "인덕션", "전기레인지",
        "전기장판", "전기담요", "담요",
        "온수매트", "제습기", "컴퓨터", "pc",
        "공기청정기", "청정기", "전기다리미", "다리미"
    ],
    4: [  # Type4
        "일반냉장고", "냉장고",
        "김치냉장고", "김치냉장",
        "무선공유기", "공유기", "셋톱박스", "셋탑박스", "셋톱"
    ],
}

def _normalize_name(s: str) -> str:
    return (s or "").lower().replace(" ", "").replace("/", "")

def _guess_device_type(device_name: str) -> int:
    """
    기기 명칭으로 Type(1~4) 추정. 매칭 실패 시 기본값 1.
    """
    n = _normalize_name(device_name)
    for t, keywords in TYPE_KEYWORDS.items():
        for kw in keywords:
            if kw in n:
                return t
    return 1  # 기본

# (옵션) 이미지 표의 합성명칭 → 채널명 보정(채널 one-hot에 도움)
APPLIANCE_SYNONYM_TO_CANON = {
    "헤어드라이어": "헤어드라이기",
    "인덕션(전기레인지)": "인덕션",
    "전기장판/담요": "전기장판",
    "무선공유기/셋톱박스": "무선공유기",
    "전자렌지": "전자레인지",
}

def _canonicalize_appliance_name(name: str) -> str:
    name = name or ""
    for syn, canon in APPLIANCE_SYNONYM_TO_CANON.items():
        if syn in name:
            return canon
    return name

def _pick_channel_index_by_name(name: str) -> int:
    """
    기기 이름으로 채널 인덱스(1~24) 추정. 없으면 24('기타').
    """
    if not name:
        return 24
    name = _canonicalize_appliance_name(str(name).strip())
    for ch_id, ap_name in CHANNEL_APPLIANCE_MAPPING.items():
        if ap_name in name or name in ap_name:
            return int(ch_id.replace('ch',''))
    # 키워드 기반 보조 추정
    n = _normalize_name(name)
    for ch_id, ap_name in CHANNEL_APPLIANCE_MAPPING.items():
        if _normalize_name(ap_name) in n or n in _normalize_name(ap_name):
            return int(ch_id.replace('ch',''))
    return 24

# -------------------------------
# 정적/시계열 피처 빌더
# -------------------------------
def build_static_features(
    house_type: int,
    device_name: str,
    energy_efficiency: Optional[float],
    all_appliance_names: List[str],
) -> List[float]:
    """
    정적 51차원:
      [house_type_encoded(1), device_type_encoded(1), energy_efficiency(1),
       channel_categories(24), appliance_categories(24)]
    """
    house_type_encoded = HOUSE_TYPE_MAPPING.get(house_type, 1)

    # (CHANGED) 기기명으로 Type 추정
    device_type_encoded = _guess_device_type(device_name)

    energy_efficiency_encoded = _safe_float(energy_efficiency, default=-1.0)

    # channel one-hot: 대상 디바이스의 채널(이름 기반 추정)
    ch_idx = _pick_channel_index_by_name(device_name)  # 1..24
    channel_categories = [0]*24
    channel_categories[ch_idx-1] = 1

    # appliance one-hot: 가구 보유 모든 기기 표시
    appliance_categories = [0]*24
    for nm in (all_appliance_names or []):
        idx = _pick_channel_index_by_name(nm)
        appliance_categories[idx-1] = 1

    return [
        float(house_type_encoded),
        float(device_type_encoded),
        float(energy_efficiency_encoded),
        *[float(v) for v in channel_categories],
        *[float(v) for v in appliance_categories],
    ]  # len == 51

def build_daily_sequence_features(
    hourly_wh: List[float],
    temperature: float,
    windchill: float,
    humidity: float,
    active_hours: List[int]
) -> List[float]:
    """
    일일 59차원:
      [total, avg, max, min, std, peak_hour, off_peak_hour] (7)
      + hourly_pattern(24)
      + [temperature, windchill, humidity] (3)
      + operation_hours(1)
      + operation_pattern(24)
    """
    if len(hourly_wh) != 24:
        raise ValueError(f"hourly_wh must be length 24, got {len(hourly_wh)}")

    arr = np.asarray(hourly_wh, dtype=float)
    total = float(np.nansum(arr))
    avg = float(np.nanmean(arr))
    maxv = float(np.nanmax(arr))
    minv = float(np.nanmin(arr))
    stdv = float(np.nanstd(arr))
    peak_hour = float(int(np.nanargmax(arr)))
    off_peak_hour = float(int(np.nanargmin(arr)))

    op_pattern = [0]*24
    for h in set(int(h) for h in (active_hours or []) if 0 <= int(h) < 24):
        op_pattern[h] = 1
    operation_hours = float(sum(op_pattern))

    seq = [
        total, avg, maxv, minv, stdv, peak_hour, off_peak_hour,
        *[float(x) for x in arr.tolist()],
        _safe_float(temperature, 0.0),
        _safe_float(windchill, 0.0),
        _safe_float(humidity, 0.0),
        operation_hours,
        *[float(v) for v in op_pattern],
    ]
    if len(seq) != 59:
        raise RuntimeError(f"daily sequence feature must be length 59, got {len(seq)}")
    return seq

def map_daily_inputs_to_features(
    daily_meta: Dict,
    device_id: str,
    hourly_wh: List[float],
) -> Tuple[List[float], List[float]]:
    """
    입력:
      daily_meta: 질문에서 합의한 포맷
      device_id: 대상 디바이스 ID
      hourly_wh: 길이 24
    출력:
      (static_features(51), daily_seq_features(59))
    """
    house_type = int(daily_meta.get("houseType", 1))
    temperature = _safe_float(daily_meta.get("temperature"), 0.0)
    windchill = _safe_float(daily_meta.get("windchill"), 0.0)
    humidity = _safe_float(daily_meta.get("humidity"), 0.0)

    appliances = daily_meta.get("appliances", []) or []

    # 대상 디바이스 메타 찾기
    target = None
    for ap in appliances:
        if str(ap.get("deviceId")) == str(device_id):
            target = ap
            break
    if target is None:
        target = {"name": "기타", "energy_efficiency": -1.0, "active_inactive": []}

    device_name = str(target.get("name", "기타"))
    energy_efficiency = _safe_float(target.get("energy_efficiency"), -1.0)
    active_hours = [int(h) for h in (target.get("active_inactive") or [])]

    static_51 = build_static_features(
        house_type=house_type,
        device_name=device_name,  # <-- 여기서 이름으로 Type 자동 추정
        energy_efficiency=energy_efficiency,
        all_appliance_names=[str(a.get("name","")) for a in appliances],
    )

    daily_59 = build_daily_sequence_features(
        hourly_wh=hourly_wh,
        temperature=temperature,
        windchill=windchill,
        humidity=humidity,
        active_hours=active_hours
    )

    return static_51, daily_59
