# feature_mapper.py
from __future__ import annotations
from typing import Dict, List, Optional, Tuple
import numpy as np

# -------------------------------
# 표준(영문) 기기명 목록 (24 슬롯)
# 1..24 인덱스를 고정적으로 사용 (학습과 동일)
# -------------------------------
APPLIANCE_SLOT_BY_CANON: Dict[str, int] = {
    "main panel": 1,
    "tv": 2,
    "fan": 3,
    "kettle": 4,
    "rice cooker": 5,
    "washer": 6,                 # (= washing machine)
    "hair dryer": 7,
    "vacuum": 8,
    "microwave": 9,
    "air fryer": 10,
    "dryer": 11,                 # (= clothes dryer)
    "dishwasher": 12,
    "air conditioner": 13,       # (= AC)
    "electric blanket": 14,      # (= electric mat)
    "water mat": 15,             # (= hot-water mat)
    "induction": 16,             # (= electric range)
    "computer": 17,              # (= PC)
    "iron": 18,
    "air purifier": 19,
    "dehumidifier": 20,
    "refrigerator": 21,          # (= fridge)
    "kimchi refrigerator": 22,   # (= kimchi fridge)
    "router": 23,                # (= wireless router, set-top 등은 여기에 포함)
    "etc": 24
}

# -------------------------------
# 동의어 → 표준(영문) 기기명 매핑
#  - 들어오는 값이 한글/영어/띄어쓰기/변형이어도 여기서 정규화
# -------------------------------
def _norm(s: str | None) -> str:
    return "" if not s else str(s).strip().lower().replace(" ", "").replace("/", "")

CANONICAL_NAME_MAP: Dict[str, str] = {}
def _add_synonyms(canon: str, *synonyms: str) -> None:
    for syn in synonyms:
        CANONICAL_NAME_MAP[_norm(syn)] = canon

# 표준명 + 동의어 등록
_add_synonyms("main panel", "main panel", "main power", "mains", "메인분전반", "분전반")
_add_synonyms("tv", "tv", "텔레비전")
_add_synonyms("fan", "fan", "선풍기")
_add_synonyms("kettle", "kettle", "전기포트")
_add_synonyms("rice cooker", "rice cooker", "전기밥솥")
_add_synonyms("washer", "washer", "washing machine", "세탁기")
_add_synonyms("hair dryer", "hair dryer", "헤어드라이기", "헤어드라이어", "드라이어")
_add_synonyms("vacuum", "vacuum", "진공청소기", "청소기")
_add_synonyms("microwave", "microwave", "전자레인지", "전자렌지", "레인지")
_add_synonyms("air fryer", "air fryer", "에어프라이어")
_add_synonyms("dryer", "dryer", "clothes dryer", "의류건조기", "건조기")
_add_synonyms("dishwasher", "dishwasher", "식기세척기", "세척기")
_add_synonyms("air conditioner", "air conditioner", "ac", "에어컨", "aircon")
_add_synonyms("electric blanket", "electric blanket", "electric mat", "전기장판", "전기담요", "담요")
_add_synonyms("water mat", "water mat", "hot-water mat", "온수매트")
_add_synonyms("induction", "induction", "electric range", "전기레인지", "인덕션")
_add_synonyms("computer", "computer", "pc", "컴퓨터")
_add_synonyms("iron", "iron", "다리미", "전기다리미")
_add_synonyms("air purifier", "air purifier", "공기청정기", "청정기")
_add_synonyms("dehumidifier", "dehumidifier", "제습기")
_add_synonyms("refrigerator", "refrigerator", "fridge", "일반냉장고", "냉장고")
_add_synonyms("kimchi refrigerator", "kimchi refrigerator", "kimchi fridge", "김치냉장고", "김치냉장")
_add_synonyms("router", "router", "wireless router", "무선공유기", "공유기", "셋톱박스", "셋탑박스", "셋톱")
_add_synonyms("etc", "etc", "기타")

def canonicalize_name(name: str | None) -> str:
    """임의의 기기명을 표준 영문 기기명으로 정규화. 실패 시 'etc'."""
    c = CANONICAL_NAME_MAP.get(_norm(name), None)
    return c if c else "etc"
def _normalize_active_hours(x) -> List[int]:
    """
    active_inactive 입력을 '활성 시간 인덱스 리스트'로 정규화.
    허용 형태:
      - 길이 24 리스트(0/1/bool/문자열) -> 값이 참인 시각만
      - 시간 인덱스 리스트 (예: [3,4,14])
      - 딕셔너리: {"00": 1, "01": 0, ...} 또는 {"00": {"active":1}, ...}
      - 문자열: "3,4,14" 또는 "010010..."(24자리)
    반환: 0..23 범위의 정수, 중복 제거, 정렬
    """
    def _as_bool(v):
        if isinstance(v, bool):
            return v
        try:
            # "1"/"0", "true"/"false", 숫자 등
            s = str(v).strip().lower()
            if s in ("1", "true", "t", "yes", "y"):
                return True
            if s in ("0", "false", "f", "no", "n", "", "none", "null"):
                return False
            # 숫자형이면 0 초과만 True
            return float(s) != 0.0
        except Exception:
            return False

    hours: List[int] = []

    # 1) 리스트
    if isinstance(x, (list, tuple)):
        if len(x) == 24:
            for i, v in enumerate(x):
                if _as_bool(v):
                    hours.append(i)
        else:
            # 시간 인덱스 리스트로 간주
            for v in x:
                try:
                    iv = int(v)
                    if 0 <= iv < 24:
                        hours.append(iv)
                except Exception:
                    continue

    # 2) 딕셔너리
    elif isinstance(x, dict):
        for hh in range(24):
            k1 = f"{hh:02d}"
            k2 = str(hh)
            v = x.get(k1, x.get(k2, None))
            if isinstance(v, dict):
                # {"active": 1} 또는 {"on":1} 등 추정
                cand = v.get("active", v.get("on", v.get("value", v.get("wh", 0))))
                if _as_bool(cand):
                    hours.append(hh)
            else:
                if _as_bool(v):
                    hours.append(hh)

    # 3) 문자열
    elif isinstance(x, str):
        s = x.strip()
        if "," in s:
            # "3,4,14"
            for p in s.split(","):
                try:
                    iv = int(p.strip())
                    if 0 <= iv < 24:
                        hours.append(iv)
                except Exception:
                    continue
        elif len(s) == 24 and all(ch in "01" for ch in s):
            # "010010..." 24자리
            for i, ch in enumerate(s):
                if ch == "1":
                    hours.append(i)
        else:
            # 단일 숫자일 수 있음
            try:
                iv = int(s)
                if 0 <= iv < 24:
                    hours.append(iv)
            except Exception:
                pass

    # 정리: 중복 제거 + 정렬
    return sorted(set(hours))
# -------------------------------
# (중요) Type 매핑: 표준 영문 기기명으로 매칭
#   - 학습/추론 일관성을 위해 여기만 수정해서 유지
# -------------------------------
DEVICE_TYPE_DEFAULT = 1
TYPE_KEYWORDS: Dict[int, List[str]] = {
    1: ["tv", "kettle", "fan"],
    2: ["dryer", "rice cooker", "dishwasher", "washer", "hair dryer", "air fryer", "vacuum", "microwave"],
    3: ["air conditioner", "induction", "electric blanket", "water mat", "dehumidifier", "computer", "air purifier", "iron"],
    4: ["refrigerator", "kimchi refrigerator", "router"],  # 상시/저전력 계열 포함
    # (선택) main panel은 예측 대상이 아니면 굳이 type 0을 쓰지 않아도 됨
}

def device_type_from_name(name: str | None) -> int:
    """기기명으로 type(1..4) 추정. 미매칭 시 기본값(1)."""
    canon = canonicalize_name(name)
    for t, names in TYPE_KEYWORDS.items():
        if canon in names:
            return t
    # 메인 분전반을 특별 취급하고 싶다면 이렇게:
    if canon == "main panel":
        return 0
    return DEVICE_TYPE_DEFAULT

def appliance_slot_from_name(name: str | None) -> int:
    """기기명으로 1..24 슬롯 인덱스 반환. 실패 시 24(etc)."""
    canon = canonicalize_name(name)
    return APPLIANCE_SLOT_BY_CANON.get(canon, 24)

# -------------------------------
# 안전 변환/피처 빌더
# -------------------------------
def _safe_float(x, default=0.0) -> float:
    try:
        if x is None or x == '' or x == 'unknown':
            return default
        return float(x)
    except Exception:
        return default

def build_static_features(
    house_type: int,
    device_name: str,
    energy_efficiency: Optional[float],
    all_appliance_names: List[str],
) -> List[float]:
    """
    정적 51차원:
      [house_type(1), device_type(1), energy_efficiency(1),
       channel_categories(24), appliance_categories(24)]
    """
    house_type_encoded = int(house_type) if house_type in (0, 1, 2) else 1
    device_type_encoded = device_type_from_name(device_name)
    energy_efficiency_encoded = _safe_float(energy_efficiency, default=-1.0)

    # 채널 원핫(현재 디바이스)
    ch_idx = appliance_slot_from_name(device_name)  # 1..24
    channel_categories = [0.0] * 24
    channel_categories[ch_idx - 1] = 1.0

    # 가구 보유 기기 전체 원핫
    appliance_categories = [0.0] * 24
    for nm in (all_appliance_names or []):
        idx = appliance_slot_from_name(nm)
        appliance_categories[idx - 1] = 1.0

    return [
        float(house_type_encoded),
        float(device_type_encoded),
        float(energy_efficiency_encoded),
        *channel_categories,
        *appliance_categories,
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

    op_pattern = [0.0] * 24
    for h in set(int(h) for h in (active_hours or []) if 0 <= int(h) < 24):
        op_pattern[h] = 1.0
    operation_hours = float(sum(op_pattern))

    seq = [
        total, avg, maxv, minv, stdv, peak_hour, off_peak_hour,
        *arr.tolist(),
        _safe_float(temperature, 0.0),
        _safe_float(windchill, 0.0),
        _safe_float(humidity, 0.0),
        operation_hours,
        *op_pattern,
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
      daily_meta: {houseId, houseType, temperature, windchill, humidity, appliances: [{name, deviceId, energy_efficiency, active_inactive}]}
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

    # 대상 디바이스 메타
    target = None
    for ap in appliances:
        if str(ap.get("deviceId")) == str(device_id):
            target = ap
            break
    if target is None:
        target = {"name": "etc", "energy_efficiency": -1.0, "active_inactive": []}

    device_name = str(target.get("name", "etc"))
    energy_efficiency = _safe_float(target.get("energy_efficiency"), -1.0)

    # ✅ 핵심: 다양한 포맷을 안전하게 정규화
    active_hours = _normalize_active_hours(target.get("active_inactive"))

    # (선택) 완전 공백이면 소비전력 기반 추론(>0을 가동으로 가정)
    if not active_hours:
        try:
            arr = np.asarray(hourly_wh, dtype=float)
            active_hours = [i for i, v in enumerate(arr) if np.isfinite(v) and v > 0]
        except Exception:
            active_hours = []

    static_51 = build_static_features(
        house_type=house_type,
        device_name=device_name,
        energy_efficiency=energy_efficiency,
        all_appliance_names=[str(a.get("name", "")) for a in appliances],
    )

    daily_59 = build_daily_sequence_features(
        hourly_wh=hourly_wh,
        temperature=temperature,
        windchill=windchill,
        humidity=humidity,
        active_hours=active_hours
    )
    return static_51, daily_59
