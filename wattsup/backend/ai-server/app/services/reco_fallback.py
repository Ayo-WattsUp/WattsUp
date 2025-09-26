from __future__ import annotations
import json, logging, math
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field
from app.core.config import settings
from app.schemas.product import ProductInfo
import numpy as np
from datetime import datetime
from app.schemas.recommendation import MCPRecommendationRequest, MCPRecommendationResponse
from app.services.llm_client import LLMClient

logger = logging.getLogger(__name__)

class UserContext(BaseModel):
    user_id: str
    device_id: str
    device_type: Optional[str] = None
    # 보강은 사용하지 않으므로 아래 값들은 기본만 둠
    members: Optional[int] = None
    monthly_power_kwh: Optional[float] = None
    # budget_level 사용 안 함
    current_device: Dict[str, Any] = Field(default_factory=dict)
    usage_patterns: Dict[str, Any] = Field(default_factory=dict)

# ---- 내부 유틸: 임의 키들을 ProductInfo 스키마 키로 정규화 ----
def _coerce_product_item(item: Dict[str, Any]) -> ProductInfo:
    """
    입력 dict의 키/타입을 ProductInfo로 맞춰 변환한다.
    - 키 매핑 지원: productId/id -> product_id, name/title -> product_name,
                   power/watts -> power_watts, specs -> specifications
    - 타입 보정: price/ power_watts 를 float로 시도
    - energy_efficiency 같은 추가 정보는 specifications로 흡수
    """
    d = dict(item) if isinstance(item, dict) else {}

    # 키 매핑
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

    # 타입 보정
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

    # 스키마 외 필드(예: energy_efficiency)는 specifications에 흡수
    spec = d.get("specifications") or {}
    if isinstance(spec, dict):
        for extra_key in ("energy_efficiency", "efficiency", "grade"):
            if extra_key in d and extra_key not in spec:
                spec[extra_key] = d[extra_key]
        d["specifications"] = spec

    # ProductInfo가 release_date 파싱(ISO8601)을 처리해줌
    return ProductInfo(**d)


# ---- 후보 조회 메인: JSON 문자열 / 파일 / 기본값 ----
async def get_fixed_fallback_candidates() -> List[ProductInfo]:
    """
    후보 제품 리스트를 ProductInfo 목록으로 반환.
    우선순위:
      1) settings.fallback_products_json (JSON 배열 문자열)
      2) settings.fallback_products_path (JSON 파일 경로)
      3) 하드코딩 기본값
    """
    # 1) 환경/설정의 JSON 문자열
    raw = getattr(settings, "fallback_products_json", None)
    if raw:
        try:
            data = json.loads(raw)
            if isinstance(data, list):
                return [_coerce_product_item(x) for x in data]
            logger.warning("[fallback] JSON는 파싱됐지만 list가 아님: type=%s", type(data))
        except Exception as e:
            logger.warning("[fallback] fallback_products_json 파싱 실패: %s", e)

    # 2) 환경/설정의 파일 경로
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

    # 3) 기본값 (언제든 교체 가능)
    defaults = [
        {
            "product_id": "FX-AC-9001",
            "product_name": "EcoAir 9k BTU",
            "category": "air_conditioner",
            "brand": "FreshX",
            "power_watts": 780.0,
            "price": 380000.0,
            "release_date": "2024-05-01T00:00:00Z",
            "specifications": {"energy_efficiency": "A+", "capacity_btu": 9000},
        },
        {
            "product_id": "NR-WM-550",
            "product_name": "NeoWash 10kg",
            "category": "washer",
            "brand": "Neoran",
            "power_watts": 950.0,
            "price": 520000.0,
            "release_date": "2024-09-15T00:00:00Z",
            "specifications": {"energy_efficiency": "A++", "capacity_kg": 10},
        },
        {
            "product_id": "LT-REF-310",
            "product_name": "LiteCool 310L",
            "category": "refrigerator",
            "brand": "Litelab",
            "power_watts": 120.0,
            "price": 610000.0,
            "release_date": "2025-01-05T00:00:00Z",
            "specifications": {"energy_efficiency": "A++", "volume_l": 310},
        },
    ]
    return [_coerce_product_item(x) for x in defaults]

class ScoredProduct(BaseModel):
    product: ProductInfo
    score: float


def _efficiency_value(specs: Dict[str, Any]) -> float:
    """
    specifications.energy_efficiency를 0~1 범위 값으로 변환.
    미제공 시 0.5로 중립 처리.
    - 문자열 등급: A+++ > A++ > A+ > A > B > C
    - 숫자(예: kWh/yr 같이 '낮을수록 좋음' 지표)는 역정규화가 이상적이나,
      여기서는 값이 섞일 수 있으니 일단 문자열 등급만 처리.
    """
    if not isinstance(specs, dict):
        return 0.5
    val = (specs.get("energy_efficiency")
           or specs.get("efficiency")
           or specs.get("grade"))
    if not val:
        return 0.5
    s = str(val).strip().upper()
    table = {
        "A+++": 1.00,
        "A++":  0.85,
        "A+":   0.70,
        "A":    0.60,
        "B":    0.40,
        "C":    0.20,
    }
    return table.get(s, 0.5)

def _normalize(values: List[Optional[float]], *, higher_is_better: bool) -> List[float]:
    """
    값 리스트를 0~1로 정규화. None은 평균으로 대체.
    - higher_is_better=True  → 큰 값이 좋음
    - higher_is_better=False → 작은 값이 좋음(역정규화)
    """
    nums = [v for v in values if isinstance(v, (int, float))]
    if not nums:
        return [0.5] * len(values)
    vmin, vmax = min(nums), max(nums)
    if math.isclose(vmin, vmax):  # 모든 값이 같음 → 전부 0.5
        base = [0.5] * len(values)
    else:
        base = []
        for v in values:
            if isinstance(v, (int, float)):
                x = (v - vmin) / (vmax - vmin)
                base.append(x)
            else:
                base.append(None)
    # 방향 반전
    if not higher_is_better:
        base = [None if x is None else (1.0 - x) for x in base]
    # None → 평균 대체
    mean = 0.5
    vals = [x for x in base if isinstance(x, (int, float))]
    if vals:
        mean = sum(vals) / len(vals)
    return [mean if x is None else float(x) for x in base]

def _recency_score(dts: List[datetime]) -> List[float]:
    """
    출시일이 최근일수록 높은 점수(0~1).
    """
    ts = []
    for dt in dts:
        if isinstance(dt, datetime):
            ts.append(dt.timestamp())
        else:
            ts.append(None)
    return _normalize(ts, higher_is_better=True)
def _filter_by_device_type(cands: List[ProductInfo], device_type: Optional[str]) -> List[ProductInfo]:
    """요청 device_type과 동일한 카테고리 상품만 남긴다(필수 제약)."""
    target = device_type
    if not target:
        return []
    return [c for c in cands if c.category == target]

def choose_best_candidate(cands: List[ProductInfo], ctx: UserContext) -> ScoredProduct:
    """
    단순 가중치 스코어링:
      - 전력소비 낮을수록 가산 (w_power)
      - 에너지효율 등급 가산 (w_eff)
      - 가격 낮을수록 소폭 가산 (w_price)  *budget_level은 사용 안 함
      - 출시 최신일수록 소폭 가산 (w_recent)
      - 카테고리=디바이스타입 일치 시 보너스 (category_bonus)
    """
    if not cands:
        raise ValueError("후보 제품이 비어 있습니다.")

    # 벡터 구성
    powers  = [c.power_watts for c in cands]
    prices  = [c.price for c in cands]
    recency = [c.release_date for c in cands]
    effs    = [_efficiency_value(c.specifications) for c in cands]

    # 정규화 점수(0~1)
    power_score  = _normalize(powers, higher_is_better=False)   # 낮을수록 좋음
    price_score  = _normalize(prices, higher_is_better=False)   # 낮을수록 좋음
    recent_score = _recency_score(recency)                      # 최근일수록 좋음
    eff_score    = effs                                         # 이미 0~1

    # 가중치 (필요 시 조정 가능)
    w_power  = 0.45
    w_eff    = 0.30
    w_price  = 0.15
    w_recent = 0.10
    category_bonus_val = 0.05

    best_idx, best_score = 0, -1.0
    for i, c in enumerate(cands):
        s = (w_power  * power_score[i] +
             w_eff    * eff_score[i]   +
             w_price  * price_score[i] +
             w_recent * recent_score[i])

        # 카테고리=디바이스타입 일치 시 보너스
        if ctx.device_type and isinstance(c.category, str):
            if c.category.lower() == str(ctx.device_type).lower():
                s += category_bonus_val

        # 안전 클램프
        s = max(0.0, min(1.0, float(s)))

        if s > best_score:
            best_score, best_idx = s, i

    return ScoredProduct(product=cands[best_idx], score=round(best_score, 3))


def _summarize_product_for_prompt(p: ProductInfo) -> Dict[str, Any]:
    eff = None
    specs = p.specifications or {}
    # 대표 효율 키만 캐치
    for k in ("energy_efficiency", "efficiency", "grade"):
        if k in specs:
            eff = specs.get(k)
            break
    return {
        "product_id": p.product_id,
        "name": p.product_name,
        "brand": p.brand,
        "category": p.category,
        "power_watts": p.power_watts,
        "energy_efficiency": eff,
        "price": p.price,
        "release_date": p.release_date.isoformat() if isinstance(p.release_date, datetime) else str(p.release_date),
    }    

def _make_rationale_prompt(user: UserContext,
                           chosen: ProductInfo,
                           chosen_score: float,
                           alternatives: List[ProductInfo]) -> tuple[str, str]:
    # 상위 대안 2~3개만 요약
    alt_summaries = [_summarize_product_for_prompt(a) for a in alternatives if a.product_id != chosen.product_id][:3]
    chosen_summary = _summarize_product_for_prompt(chosen)

    # system 프롬프트
    system = (
        "You are an independent product recommendation advisor, NOT a salesperson. "
        "Write in Korean with a professional yet bright and cheerful tone. "
        "Keep it concise and concrete. "
        "Focus on energy usage, user fit, and value from the consumer's perspective. "
        "Avoid marketing buzzwords and sales language. "
        "Use friendly but expert language that builds trust. "
        "Present honest pros and cons when relevant. "
        "Output 3~5 bullet points and then one final summary sentence."
    )

    # user 프롬프트
    user_block = {
        "User": {
            "user_id": user.user_id,
            "device_id": user.device_id,
            "device_type": user.device_type,
            # 선택적으로 포함될 수 있는 항목들
            "monthly_power_kwh": user.monthly_power_kwh,
            "usage_patterns": user.usage_patterns or {},
        },
        "Chosen Product": {**chosen_summary, "score": chosen_score},
        "Top Alternatives": alt_summaries,
        "Instructions": [
            "불릿 3~5개로 핵심 이유를 작성하세요.",
            "마지막 줄에는 '예상 절감효과/가치'를 한 문장으로 요약하세요.",
            "코드블록이나 JSON으로 출력하지 말고, 순수 텍스트로만 작성하세요.",
        ],
    }
    user_text = json.dumps(user_block, ensure_ascii=False, indent=2)
    return system, user_text

def _strip_code_fences(text: str) -> str:
    if not text:
        return text
    t = text.strip()
    if t.startswith("```"):
        # ```lang\n...\n``` 패턴 제거
        t = t.strip("`").strip()
        # 일부 모델은 "json" 또는 "text"를 붙일 수 있음 → 첫 줄 제거
        lines = t.splitlines()
        if lines and lines[0].lower() in ("json", "text", "markdown"):
            lines = lines[1:]
        t = "\n".join(lines).strip()
    return t

async def build_llm_rationale(user: UserContext,
                              scored: ScoredProduct,
                              candidates: List[ProductInfo]) -> str:
    """
    최종 선택 제품과 대안들을 요약하여 LLM으로 근거를 생성.
    실패 시 로컬 최소 근거로 폴백.
    """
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
        # === 로컬 최소 근거 폴백 ===
        p = scored.product
        eff = (p.specifications or {}).get("energy_efficiency")
        lines = [
            f"- 에너지 효율 등급: {eff if eff else '정보 없음'}",
            f"- 정격 소비전력: {p.power_watts}W",
            f"- 가격대: {p.price}원",
            f"- 사용 기기 유형 적합성: {user.device_type or '알 수 없음'}",
        ]
        if user.monthly_power_kwh:
            lines.append(f"- 최근 월 전력 사용량 근사: {user.monthly_power_kwh}kWh")
        lines.append("⇒ 예상 절감효과/가치: 에너지 효율 개선에 따른 전력 비용 절감 기대")
        return "\n".join(lines)

from app.services.state import window_store

async def _hydrate_from_window_store(ctx: UserContext) -> None:
    try:
        dev = str(ctx.device_id)
        if not window_store.is_ready(dev):
            print("window_store is not ready")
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

        # ✅ 샘플 day 문자열 안전 추출
        days: List[str] = []
        for s in samples:
            d = getattr(s, "day", None) or getattr(s, "date", None)
            if d is None and isinstance(s, dict):
                d = s.get("day") or s.get("date")
            if isinstance(d, str):
                days.append(d[:10])  # 'YYYY-MM-DD...' → 'YYYY-MM-DD'만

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
        print("ctx.usage_patterns", ctx.usage_patterns)
    except Exception as e:
        logger.warning("[fallback] window_store 보강 실패: %s", e)


async def load_user_context(user_id: int, device_id: int, device_type: Optional[str]) -> UserContext:
    ctx = UserContext(
        user_id=user_id,
        device_id=device_id,
        device_type=device_type,
        current_device={"device_id": device_id, "type": device_type},
        # usage_patterns/monthly_power_kwh 등은 비워둠
    )

    await _hydrate_from_window_store(ctx)
    return ctx


# =========================
# 폴백 파이프라인 진입점
# =========================

async def _fallback_recommendation_pipeline(request: MCPRecommendationRequest) -> MCPRecommendationResponse:
    """
    - 추천 후보(나중에 교체 가능) 로드
    - 사용자 컨텍스트 로드
    - LLM에 근거 생성 요청
    - 최종 {productId, score, rationale} 조립
    """
    # 1) 후보 확보
    candidates = await get_fixed_fallback_candidates()

    req_device_type = getattr(request, "deviceType", getattr(request, "cagegory", None))
    filtered = _filter_by_device_type(candidates, req_device_type)

    if not filtered:
        msg = f"요청 디바이스 유형과 동일한 카테고리 상품이 없습니다: {req_device_type}"
        logger.warning("[fallback] %s", msg)
        return MCPRecommendationResponse(
            productId="no-match-device-type",
            score=0.0,
            rationale="",
        )

    # 2) 유저 컨텍스트
    user_ctx = await load_user_context(
        user_id=getattr(request, "userId", getattr(request, "user_id", None)),
        device_id=getattr(request, "deviceId", getattr(request, "device_id", None)),
        device_type=req_device_type,
    )

    # 3) 간단 랭킹
    scored = choose_best_candidate(filtered, user_ctx)

    # 4) LLM 근거
    rationale = await build_llm_rationale(
        user=user_ctx,
        scored=scored,
        candidates=filtered,
    )

    # 5) 최종 응답
    return MCPRecommendationResponse(
        productId=str(scored.product.product_id),
        score=float(scored.score),  # 0~1
        rationale=rationale,
    )