# app/services/reco_callback.py
from __future__ import annotations
import json, logging, math, re
from typing import Any, Dict, List, Optional, Tuple
from pydantic import BaseModel, Field
from app.core.config import settings
from app.schemas.product import ProductInfo
import numpy as np
from datetime import datetime
from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse
from app.services.llm_client import LLMClient

# Mongo helpers
from app.databases import database_mongo as dm
from app.databases.database_mongo import (
    is_mongo_connected,
    MONGODB_FORECAST_COLL,
    MONGODB_RECOMMENDATION_COLL,
)

logger = logging.getLogger(__name__)

# =========================
# 모델/컨텍스트
# =========================

class UserContext(BaseModel):
    user_id: str
    device_id: str
    device_type: Optional[str] = None
    # 슬라이딩 윈도우는 사용 패턴만 보강
    members: Optional[int] = None
    monthly_power_kwh: Optional[float] = None
    current_device: Dict[str, Any] = Field(default_factory=dict)
    usage_patterns: Dict[str, Any] = Field(default_factory=dict)

# =========================
# 카테고리 정규화 (강화)
# =========================

_PREFIX_NOISE = {
    "recommended", "recommendation", "recommend", "rec",
    "baseline", "new", "old", "orig", "original", "current",
    "prev", "previous", "candidate", "proposed", "suggested",
    "replacement", "replaced", "forecast", "predicted",
}

def _canon_category(s: Optional[str]) -> str:
    if not s:
        return ""
    t = s.strip().lower()
    t = t.replace("-", " ").replace("_", " ")
    parts = [p for p in re.split(r"\s+", t) if p]
    parts = [p for p in parts if p not in _PREFIX_NOISE]
    joined = "".join(parts)

    if "television" in joined or "tv" in joined:
        return "tv"
    if "airconditioner" in joined or joined == "ac" or ("air" in joined and "condition" in joined):
        return "aircon"
    if "washingmachine" in joined or "washer" in joined or "laundry" in joined:
        return "washer"
    if "dryer" == joined or "tumbledryer" in joined or ("dry" in joined and "machine" in joined):
        return "dryer"
    if "refrigerator" in joined or "fridge" in joined:
        return "refrigerator"
    if "dehumidifier" in joined:
        return "dehumidifier"
    if "microwave" in joined:
        return "microwave"
    if "kettle" in joined:
        return "kettle"
    if "fan" in joined or "aircirculator" in joined:
        return "fan"
    if "airpurifier" in joined or ("air" in joined and "purifier" in joined):
        return "air purifier"
    if "ricecooker" in joined or ("rice" in joined and "cooker" in joined):
        return "rice cooker"
    if "mainpanel" in joined or ("main" in joined and "panel" in joined):
        return "main panel"
    return s.strip().lower()

def _name_to_category(name: Optional[str]) -> str:
    return _canon_category(name)

def _fix_release_date_inplace(d: Dict[str, Any]) -> None:
    rd = d.get("release_date")
    if isinstance(rd, str):
        s = rd.strip()
        if re.fullmatch(r"\d{4}-\d{2}", s):
            d["release_date"] = f"{s}-01"
        elif re.fullmatch(r"\d{4}", s):
            d["release_date"] = f"{s}-01-01"

# ---- 내부 유틸: 임의 키들을 ProductInfo 스키마 키로 정규화 ----
def _coerce_product_item(item: Dict[str, Any]) -> ProductInfo:
    d = dict(item) if isinstance(item, dict) else {}
    key_map = {
        "productId": "product_id",
        "id": "product_id",
        "name": "product_name",
        "title": "product_name",
        "power": "power_watts",
        "watts": "power_watts",
        "specs": "specifications",
    }
    for src, dst in key_map.items():
        if src in d and dst not in d:
            d[dst] = d[src]
    try:
        if "price" in d and d["price"] is not None:
            d["price"] = float(d["price"])
    except Exception:
        logger.debug("[fallback] price float 변환 실패: %r", d.get("price"))
    try:
        if "power_watts" in d and d["power_watts"] is not None:
            d["power_watts"] = float(d["power_watts"])
    except Exception:
        logger.debug("[fallback] power_watts float 변환 실패: %r", d.get("power_watts"))

    _fix_release_date_inplace(d)

    spec = d.get("specifications") or {}
    if isinstance(spec, dict):
        for extra_key in ("energy_efficiency", "efficiency", "grade"):
            if extra_key in d and extra_key not in spec:
                spec[extra_key] = d[extra_key]
        d["specifications"] = spec

    if "category" in d and d["category"]:
        d["category"] = _canon_category(str(d["category"]))

    return ProductInfo(**d)

# =========================
# 후보 조회 (고정/환경)
# =========================

async def get_fixed_fallback_candidates() -> List[ProductInfo]:
    raw = getattr(settings, "fallback_products_json", None)
    if raw:
        try:
            data = json.loads(raw)
            if isinstance(data, list):
                return [_coerce_product_item(x) for x in data]
            logger.warning("[fallback] JSON는 파싱됐지만 list가 아님: type=%s", type(data))
        except Exception as e:
            logger.warning("[fallback] fallback_products_json 파싱 실패: %s", e)

    path = getattr(settings, "fallback_products_path", None)
    if path:
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                return [_coerce_product_item(x) for x in data]
            logger.warning("[fallback] 파일 내용이 list가 아님: %s", path)
        except Exception as e:
            logger.warning("[fallback] 파일 로드 실패(%s): %s", path, e)

    defaults = [
        {   # tv
            "product_id": "93702980",
            "product_name": "삼성전자 Crystal UHD KU43F6050FFXKR",
            "category": "tv",
            "brand": "삼성전자",
            "power_watts": 75.0,
            "price": 421210.0,
            "release_date": "2025-04",
            "specifications": {"display": "LED", "resolution": "FHD", "size_inch": 43},
        },
        {   # washer
            "product_id": "51817685",
            "product_name": "삼성전자 비스포크 AI 콤보 WD25DB8995BC",
            "category": "washer",
            "brand": "삼성전자",
            "power_watts": 112.2,
            "price": 3285850.0,
            "release_date": "2024-05",
            "specifications": {"capacity_kg": 25},
        },
        {   # aircon
            "product_id": "44217743",
            "product_name": "삼성전자 비스포크 무풍 갤러리 청정 AF19DX838WSS",
            "category": "aircon",
            "brand": "삼성전자",
            "power_watts": 1950.0,
            "price": 2425000.0,
            "release_date": "2024-03",
            "specifications": {"area": 19},
        },
        {   # aircon
            "product_id": "77858438",
            "product_name": "삼성전자 비스포크 무풍 클래식 AF70F17D24LS",
            "category": "aircon",
            "brand": "삼성전자",
            "power_watts": 2050.0,
            "price": 1861000.0,
            "release_date": "2025-03",
            "specifications": {"area": 17},
        },
    ]
    return [_coerce_product_item(x) for x in defaults]

class ScoredProduct(BaseModel):
    product: ProductInfo
    score: float

# =========================
# 수치 스코어(폴백용)
# =========================

def _normalize(values: List[Optional[float]], *, higher_is_better: bool) -> List[float]:
    nums = [v for v in values if isinstance(v, (int, float))]
    if not nums:
        return [0.5] * len(values)
    vmin, vmax = min(nums), max(nums)
    if math.isclose(vmin, vmax):
        base = [0.5] * len(values)
    else:
        base = [(float(v) - vmin) / (vmax - vmin) if isinstance(v, (int, float)) else None for v in values]
    if not higher_is_better:
        base = [None if x is None else (1.0 - x) for x in base]
    vals = [x for x in base if isinstance(x, (int, float))]
    mean = sum(vals) / len(vals) if vals else 0.5
    return [mean if x is None else float(x) for x in base]

def _recency_score(dts: List[datetime]) -> List[float]:
    ts = []
    for dt in dts:
        ts.append(dt.timestamp() if isinstance(dt, datetime) else None)
    return _normalize(ts, higher_is_better=True)

def _filter_by_device_type(cands: List[ProductInfo], device_type: Optional[str]) -> List[ProductInfo]:
    target = _canon_category(device_type)
    if not target:
        return []
    filt = [c for c in cands if _canon_category(c.category) == target]
    if not filt:
        jt = "".join(target.split())
        for c in cands:
            if jt in "".join(_canon_category(c.category).split()):
                filt.append(c)
    return filt

def choose_best_candidate(cands: List[ProductInfo], ctx: UserContext) -> ScoredProduct:
    if not cands:
        raise ValueError("후보 제품이 비어 있습니다.")
    powers  = [c.power_watts for c in cands]
    prices  = [c.price for c in cands]
    recency = [c.release_date for c in cands]
    power_score  = _normalize(powers, higher_is_better=False)
    price_score  = _normalize(prices, higher_is_better=False)
    recent_score = _recency_score(recency)
    w_power, w_price, w_recent = 0.60, 0.25, 0.15
    best_idx, best_score = 0, -1.0
    for i in range(len(cands)):
        s = (w_power  * power_score[i] +
             w_price  * price_score[i] +
             w_recent * recent_score[i])
        s = max(0.0, min(1.0, float(s)))
        if s > best_score:
            best_score, best_idx = s, i
    return ScoredProduct(product=cands[best_idx], score=round(best_score, 3))

# =========================
# LLM 근거(폴백)
# =========================

def _summarize_product_for_prompt(p: ProductInfo) -> Dict[str, Any]:
    return {
        "product_id": p.product_id,
        "name": p.product_name,
        "brand": p.brand,
        "category": p.category,
        "power_watts": p.power_watts,
        "price": p.price,
        "release_date": p.release_date.isoformat() if isinstance(p.release_date, datetime) else str(p.release_date),
    }

def _make_rationale_prompt(user: UserContext,
                           chosen: ProductInfo,
                           chosen_score: float,
                           alternatives: List[ProductInfo]) -> tuple[str, str]:
    alt_summaries = [
        _summarize_product_for_prompt(a)
        for a in alternatives
        if a.product_id != chosen.product_id
    ][:3]
    chosen_summary = _summarize_product_for_prompt(chosen)

    baseline_tv_low_days = bool(
        (user.usage_patterns or {}).get("baseline_tv_low_days", False)
    )
    aging_evidence_text = (
        "교체 전 TV 예측에서 비정상적으로 낮은 일일 사용 구간이 반복되어, "
        "유휴/누설 소비 등 노후화로 인한 전력 손실 신호가 관찰되었습니다."
        if baseline_tv_low_days else
        "교체 전 예측에서도 낮은 사용 구간은 제한적이지만, 장기적 관점에서 노후화에 따른 손실 가능성을 줄이는 방향이 권장됩니다."
    )

    system = (
        "당신은 판매원이 아닌 독립적인 가전 추천 어드바이저입니다. "
        "우리는 이미 '교체를 추천'한다는 전제 하에 설명합니다. "
        "절감액/절감 kWh/절감 비율/기간/ROI/손익분기/투자 회수기간 등 정량 수치나 투자회수기간 언급은 절대 금지합니다. "
        "한국어로, 전문적이되 밝고 친근한 톤으로 간결하고 구체적으로 작성하세요. "
        "핵심: 교체 전 예측에서 관찰된 '비정상적으로 낮은 일일 사용 구간'을 "
        "노후화로 인한 전력 손실(스탠바이 누설/유휴·비정상 소비)의 증거로 삼아, "
        "교체가 이 손실을 줄여줄 수 있다는 필요성을 분명히 제시하세요. "
        "단점이나 비추천 표현은 피하고, 불가피한 고려사항은 같은 문장 안에서 즉시 보완책/강점을 함께 제시하세요. "
        "(숫자·범위·백분율·기간·임계값 자체를 노출하지 마세요). "
        "제품 출시일은 과거형으로만 서술하세요. "
        "결과는 불릿 3~5개와 마지막 한 줄 요약으로 출력합니다(정량 수치 금지)."
    )

    user_block = {
        "User": {
            "user_id": user.user_id,
            "device_id": user.device_id,
            "device_type": user.device_type,
            "monthly_power_kwh": user.monthly_power_kwh,
            "usage_patterns": user.usage_patterns or {},
        },
        "Chosen Product": {**chosen_summary, "score": chosen_score},
        "Top Alternatives": alt_summaries,
        "ReplacementEvidence": {
            "baseline_tv_low_values_present": baseline_tv_low_days,
            "aging_loss_reasoning_text": aging_evidence_text,
        },
        "Instructions": [
            "교체 필요성의 핵심 근거로 '노후화로 인한 전력 손실 감소'를 강조하세요.",
            "불릿 3~5개로 작성하고, 적어도 한 불릿은 aging_loss_reasoning_text를 바탕으로 설명하세요.",
            "단점이 있다면 같은 문장 안에 즉시 보완책/강점을 붙여서 균형 있게 제시하세요.",
            "정량 수치(금액, kWh, %, 기간, 임계 등)는 어떤 형태로도 제시하지 마세요.",
            "투자 회수기간·ROI·손익분기점 관련 표현은 일체 금지합니다.",
            "코드블록이나 JSON 없이 순수 텍스트로만 작성하세요.",
        ],
    }
    user_text = json.dumps(user_block, ensure_ascii=False, indent=2)
    return system, user_text

def _strip_code_fences(text: str) -> str:
    if not text:
        return text
    t = text.strip()
    if t.startswith("```"):
        t = t.strip("`").strip()
        lines = t.splitlines()
        if lines and lines[0].lower() in ("json", "text", "markdown"):
            lines = lines[1:]
        t = "\n".join(lines).strip()
    return t

async def build_llm_rationale(user: UserContext,
                              scored: ScoredProduct,
                              candidates: List[ProductInfo]) -> str:
    try:
        system, user_prompt = _make_rationale_prompt(
            user=user,
            chosen=scored.product,
            chosen_score=float(scored.score),
            alternatives=candidates,
        )
        llm = LLMClient()
        txt = await llm.generate(system=system, user=user_prompt, max_tokens=600)
        return _strip_code_fences(txt) or "추천 사유 생성됨."
    except Exception as e:
        logger.error("[fallback] LLM 근거 생성 실패: %s", e)
        p = scored.product
        lines = [
            f"- 정격 소비전력: {p.power_watts}W",
            f"- 가격대(카탈로그 기준): {p.price}원" if p.price is not None else "- 가격 정보 없음",
        ]
        if isinstance(p.release_date, datetime):
            lines.append(f"- 출시 시점: {p.release_date.date().isoformat()}")
        if user.monthly_power_kwh:
            lines.append(f"- 사용자 최근 월 전력 사용량 근사: {user.monthly_power_kwh}kWh")
        lines.append("⇒ 요약: 전력소비가 낮고(또는 동급 대비 유리) 가격·출시 시점을 고려했을 때 합리적인 선택입니다.")
        return "\n".join(lines)

# =========================
# 슬라이딩 윈도우로 사용자 패턴만 보강
# =========================

from app.services.state import window_store

async def _hydrate_from_window_store(ctx: UserContext) -> None:
    try:
        dev = str(ctx.device_id)
        if not window_store.is_ready(dev):
            logger.debug("window_store not ready")
            return

        hourly_mat, totals = window_store.get_arrays(dev)
        samples = window_store.get_window(dev)
        if getattr(hourly_mat, "size", 0) == 0 or not samples:
            return

        total_wh_14 = float(np.nansum(totals))
        daily_kwh_mean = float(np.nanmean(totals)) / 1000.0
        monthly_kwh_est = (total_wh_14 / 1000.0) * (30.0 / max(1, len(totals)))

        avg_hourly = np.nanmean(hourly_mat, axis=0)
        peak_hours = sorted(range(24), key=lambda h: avg_hourly[h], reverse=True)[:3]
        evening_peak = any(18 <= h <= 21 for h in peak_hours)

        days: List[str] = []
        for s in samples:
            d = getattr(s, "day", None) or getattr(s, "date", None)
            if d is None and isinstance(s, dict):
                d = s.get("day") or s.get("date")
            if isinstance(d, str):
                days.append(d[:10])

        weekend_days = sum(1 for d in days if datetime.strptime(d, "%Y-%m-%d").weekday() >= 5) if days else 0
        weekend_ratio = float(weekend_days) / len(days) if days else 0.0

        if ctx.monthly_power_kwh is None:
            ctx.monthly_power_kwh = round(monthly_kwh_est, 3)
        ctx.usage_patterns.update({
            "peak_hours_top3": peak_hours,
            "evening_peak": evening_peak,
            "weekend_ratio": round(weekend_ratio, 3),
            "daily_kwh_mean": round(daily_kwh_mean, 3),
        })
        ctx.current_device.update({
            "recent_14d_kwh": round(total_wh_14 / 1000.0, 3),
            "recent_peak_hours": peak_hours,
        })
    except Exception as e:
        logger.warning("[fallback] window_store 보강 실패: %s", e)

async def load_user_context(user_id: int, device_id: int, device_type: Optional[str]) -> UserContext:
    ctx = UserContext(
        user_id=str(user_id),
        device_id=str(device_id),
        device_type=device_type,
        current_device={"device_id": device_id, "type": device_type},
    )
    await _hydrate_from_window_store(ctx)
    return ctx

# =========================
# Mongo에서 예측 스냅샷 수집
# =========================

async def _fetch_forecast_snapshot(user_id: str, run_date: Optional[str] = None) -> Dict[str, Any]:
    snapshot = {"userId": str(user_id), "run_date": None, "by_category": {}}
    if not is_mongo_connected():
        logger.info("Mongo 연결 없음: forecast snapshot 생략")
        return snapshot
    try:
        coll = dm._db[MONGODB_FORECAST_COLL]  # type: ignore
        q: Dict[str, Any] = {"userId": str(user_id)}
        if run_date:
            q["run_date"] = run_date
        doc = await coll.find_one(q, sort=[("generated_at", -1)])
        if not doc:
            return snapshot

        snapshot["run_date"] = doc.get("run_date")
        devices = doc.get("devices", []) or []
        agg: Dict[str, Dict[str, Any]] = {}

        for d in devices:
            cat = _name_to_category(d.get("name", ""))
            days = d.get("days") or {}
            if not isinstance(days, dict):
                continue
            s_wh = 0.0
            nz = 0
            for _, v in days.items():
                try:
                    x = float(v)
                    s_wh += x
                    if x > 0:
                        nz += 1
                except Exception:
                    continue
            if cat not in agg:
                agg[cat] = {"monthly_wh": 0.0, "nonzero_days": 0}
            agg[cat]["monthly_wh"] += s_wh
            agg[cat]["nonzero_days"] += nz

        for cat, val in agg.items():
            val["monthly_kwh"] = round(val["monthly_wh"] / 1000.0, 6)

        snapshot["by_category"] = agg
        return snapshot
    except Exception as e:
        logger.warning("forecast snapshot 생성 실패: %s", e)
        return snapshot

async def _fetch_recommendation_snapshot(user_id: str, run_date: Optional[str] = None) -> Dict[str, Any]:
    snapshot = {"userId": str(user_id), "run_date": None, "by_category": {}}
    if not is_mongo_connected():
        logger.info("Mongo 연결 없음: recommendation snapshot 생략")
        return snapshot
    try:
        coll = dm._db[MONGODB_RECOMMENDATION_COLL]  # type: ignore
        q: Dict[str, Any] = {"userId": str(user_id)}
        if run_date:
            q["run_date"] = run_date
        doc = await coll.find_one(q, sort=[("generated_at", -1)])
        if not doc:
            return snapshot

        snapshot["run_date"] = doc.get("run_date")
        devices = doc.get("devices", []) or []
        agg: Dict[str, Dict[str, Any]] = {}

        for d in devices:
            cat = _name_to_category(d.get("name", ""))
            days = d.get("days") or {}
            if not isinstance(days, dict):
                continue
            s_wh = 0.0
            nz = 0
            for _, v in days.items():
                try:
                    x = float(v)
                    s_wh += x
                    if x > 0:
                        nz += 1
                except Exception:
                    continue
            if cat not in agg:
                agg[cat] = {"monthly_wh": 0.0, "nonzero_days": 0}
            agg[cat]["monthly_wh"] += s_wh
            agg[cat]["nonzero_days"] += nz

        for cat, val in agg.items():
            val["monthly_kwh"] = round(val["monthly_wh"] / 1000.0, 6)

        snapshot["by_category"] = agg
        return snapshot
    except Exception as e:
        logger.warning("recommendation snapshot 생성 실패: %s", e)
        return snapshot

# ===== 노후화(200 이하) 내부 플래그 계산 =====

async def _infer_aging_flag_from_forecasts(
    user_id: str,
    category: str,
    run_date: Optional[str] = None,
    low_threshold_wh: float = 200.0,
    min_ratio: Optional[float] = None,
) -> bool:
    """
    forecast 문서에서 해당 카테고리의 일일 예측 중 low_threshold 이하 비율이
    설정된 비율(min_ratio, 기본 0.2) 이상이면 True.
    (숫자는 외부 노출 금지; 내부 판단에만 사용)
    """
    if not is_mongo_connected():
        return False

    ratio_cut = float(getattr(settings, "aging_low_ratio_min", 0.2) if min_ratio is None else min_ratio)

    try:
        coll = dm._db[MONGODB_FORECAST_COLL]  # type: ignore
        q: Dict[str, Any] = {"userId": str(user_id)}
        if run_date:
            q["run_date"] = run_date
        doc = await coll.find_one(q, sort=[("generated_at", -1)])
        if not doc:
            return False

        total, low = 0, 0
        for d in doc.get("devices", []) or []:
            if _name_to_category(d.get("name", "")) != category:
                continue
            days = d.get("days") or {}
            if not isinstance(days, dict):
                continue
            for _, v in days.items():
                try:
                    x = float(v)
                except Exception:
                    continue
                total += 1
                if x <= low_threshold_wh:
                    low += 1
        if total == 0:
            return False
        ratio = low / total
        return ratio >= ratio_cut
    except Exception as e:
        logger.warning("aging flag 계산 실패: %s", e)
        return False

# =========================
# LLM 스코어러 (UPDATED: 절감/ROI/불릿 제거)
# =========================

def _make_scoring_prompt(
    user: UserContext,
    candidates: List[ProductInfo],
    external_meta: Optional[Dict[str, Any]],
    forecast_snapshot: Optional[Dict[str, Any]],
    reco_snapshot: Optional[Dict[str, Any]],
) -> tuple[str, str]:
    valid_watts = [c.power_watts for c in candidates if isinstance(c.power_watts, (int, float))]
    typical_watts = float(np.median(valid_watts)) if valid_watts else None

    cat = _canon_category(user.device_type)
    base_kwh = 0.0
    new_kwh: Optional[float] = None
    try:
        if forecast_snapshot and forecast_snapshot.get("by_category", {}).get(cat):
            base_kwh = float(forecast_snapshot["by_category"][cat].get("monthly_kwh", 0.0))
    except Exception:
        logger.debug(f"[scoring] baseline lookup failed for '{cat}'", exc_info=True)
    try:
        if reco_snapshot and reco_snapshot.get("by_category", {}).get(cat):
            new_kwh = float(reco_snapshot["by_category"][cat].get("monthly_kwh", 0.0))
    except Exception:
        logger.debug(f"[scoring] new lookup failed for '{cat}'", exc_info=True)

    rules = {
        "weights": {"power": 0.45, "price": 0.20, "recent": 0.10, "fit": 0.25},
        "normalization": "min_max",
        "missing_value_policy": "use 0.5 (neutral) if field missing",
        "fit_rules": {
            "aircon": "if specs.area and external_meta.house_area exist: within ±20% -> 1.0; outside decays to 0 by ±60%; else 0.5",
            "washer": "if specs.capacity_kg and user.members exist: ideal≈members*5kg; score decays with relative distance; else 0.5",
            "tv": "if specs.size_inch and external_meta.viewing_distance_m exist: use size≈distance_m*25~30 heuristic; else 0.5",
            "common": "if user.usage_patterns.evening_peak and category=='tv' add +0.1; if weekend_ratio>0.5 and category in ['washer','dryer'] add +0.1; clamp [0,1]",
        },
        # 내부 힌트: baseline vs new를 '점수 반영'에만 사용하되, 어떤 수치도 출력하지 말 것
        "scoring_hints": {
            "baseline_monthly_kwh_from_forecast": base_kwh,
            "new_monthly_kwh_from_recommendations": new_kwh,
            "fallback_ratio_when_new_missing": {
                "typical_power_watts_for_category": typical_watts,
                "method": "If new is null, prefer candidates with lower power_watts vs typical; reflect only in scores."
            },
            "do_not_output_any_numbers": True
        },
        "output": {
            "format": "STRICT JSON ONLY",
            "schema": {
                "scores": [{
                    "product_id": "string",
                    "subscores": {"power": 0, "price": 0, "recent": 0, "fit": 0},
                    "score": 0,
                    "notes": ["string"]
                }],
                "best_product_id": "string"
            },
            "precision": 3
        },
        "language": "none"
    }

    def _pack(p: ProductInfo) -> Dict[str, Any]:
        return {
            "product_id": p.product_id,
            "name": p.product_name,
            "brand": p.brand,
            "category": _canon_category(p.category),
            "power_watts": p.power_watts,
            "price": p.price,
            "release_date": (p.release_date.isoformat() if isinstance(p.release_date, datetime) else str(p.release_date)),
            "specifications": p.specifications or {}
        }

    payload = {
        "user": {
            "user_id": user.user_id,
            "device_id": user.device_id,
            "device_type": _canon_category(user.device_type),
            "members": user.members,
            "usage_patterns": user.usage_patterns,
            "current_device": user.current_device
        },
        "external_meta": external_meta or {},
        "forecast_snapshot": forecast_snapshot or {},
        "recommendation_snapshot": reco_snapshot or {},
        "category": cat,
        "precomputed": {
            "typical_power_watts": typical_watts,
        },
        "candidates": [_pack(c) for c in candidates],
        "rules": rules
    }

    system = (
        "You are an impartial appliance recommendation scorer. "
        "Compare candidates and compute scores using the provided weights and hints. "
        "Use baseline vs new kWh ONLY as internal signal to adjust scores. "
        "Return STRICT JSON ONLY with scores and best_product_id. "
        "DO NOT include any natural language, bullets, summaries, savings amounts, kWh values, percentages, or ROI."
    )
    user_text = json.dumps(payload, ensure_ascii=False, indent=2)
    return system, user_text

def _extract_json(text: str) -> Optional[dict]:
    if not text:
        return None
    m = re.search(r"\{.*\}", text, re.S)
    s = m.group(0) if m else text.strip()
    try:
        return json.loads(s)
    except Exception:
        return None

async def llm_score_candidates(
    user: UserContext,
    candidates: List[ProductInfo],
    external_meta: Optional[Dict[str, Any]] = None,
    forecast_snapshot: Optional[Dict[str, Any]] = None,
    reco_snapshot: Optional[Dict[str, Any]] = None,
) -> tuple[ProductInfo, float, Dict[str, Any]]:
    system, user_prompt = _make_scoring_prompt(user, candidates, external_meta, forecast_snapshot, reco_snapshot)
    llm = LLMClient()
    txt = await llm.generate(system=system, user=user_prompt, max_tokens=900)
    obj = _extract_json(txt)
    if not obj or "scores" not in obj:
        raise RuntimeError("LLM scoring JSON parse failed")

    score_by_id = {str(e["product_id"]): float(e.get("score", 0.0)) for e in obj.get("scores", []) if "product_id" in e}
    if not score_by_id:
        raise RuntimeError("LLM scoring returned empty list")

    best_id = str(obj.get("best_product_id") or max(score_by_id, key=score_by_id.get))
    best_score = float(score_by_id.get(best_id, 0.0))

    pid_map = {str(p.product_id): p for p in candidates}
    if best_id not in pid_map:
        best_id = max(score_by_id, key=score_by_id.get)
    return pid_map[best_id], round(best_score, 3), obj

# =========================
# 파이프라인 진입점
# =========================

async def _fallback_recommendation_pipeline(request: MCPRecommendationRequest) -> MCPRecommendationResponse:
    candidates = await get_fixed_fallback_candidates()

    req_device_type_raw = getattr(request, "deviceType", getattr(request, "cagegory", None))
    req_device_type = _canon_category(req_device_type_raw)

    filtered = _filter_by_device_type(candidates, req_device_type)
    if not filtered:
        msg = f"요청 디바이스 유형과 동일한 카테고리 상품이 없습니다: {req_device_type_raw}"
        logger.warning("[fallback] %s", msg)
        return MCPRecommendationResponse(
            productId="no-match-device-type",
            score=0.0,
            rationale="",
        )

    user_ctx = await load_user_context(
        user_id=getattr(request, "userId", getattr(request, "user_id", None)),
        device_id=getattr(request, "deviceId", getattr(request, "device_id", None)),
        device_type=req_device_type,
    )

    run_date = getattr(request, "run_date", None)
    forecast_snapshot = await _fetch_forecast_snapshot(str(user_ctx.user_id), run_date)
    reco_snapshot     = await _fetch_recommendation_snapshot(str(user_ctx.user_id), run_date)

    # ✅ 노후화(200 이하) 내부 플래그 계산 → 사용자 설명에만 활용(숫자 노출 금지)
    try:
        aging_flag = await _infer_aging_flag_from_forecasts(
            user_id=str(user_ctx.user_id),
            category=req_device_type,
            run_date=run_date,
            low_threshold_wh=200.0,
        )
        user_ctx.usage_patterns["baseline_tv_low_days"] = bool(aging_flag)
    except Exception as e:
        logger.warning("aging flag set 실패: %s", e)

    external_meta = getattr(request, "externalMeta", None) or getattr(request, "meta", None)

    try:
        best_p, best_s, _raw = await llm_score_candidates(
            user_ctx, filtered, external_meta, forecast_snapshot, reco_snapshot
        )

        # ✅ 사용자 노출용 텍스트는 항상 별도 생성(절감/ROI/숫자 노출 방지)
        rationale = await build_llm_rationale(
            user=user_ctx,
            scored=ScoredProduct(product=best_p, score=best_s),
            candidates=filtered,
        )

        return MCPRecommendationResponse(
            productId=str(best_p.product_id),
            score=float(best_s),
            rationale=rationale,
        )

    except Exception as e:
        logger.warning("[fallback] LLM scoring failed, fallback to local: %r", e)

        scored = choose_best_candidate(filtered, user_ctx)
        rationale = await build_llm_rationale(user=user_ctx, scored=scored, candidates=filtered)
        return MCPRecommendationResponse(
            productId=str(scored.product.product_id),
            score=float(scored.score),
            rationale=rationale,
        )
