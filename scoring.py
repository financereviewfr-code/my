import os
from dataclasses import dataclass
from datetime import datetime
from typing import Dict, Optional

try:
    import whois
except ImportError:  # pragma: no cover - optional dependency
    whois = None


@dataclass
class ScoreResult:
    score: float
    reason: str


HIGH_VALUE_KEYWORDS = {"crypto", "ai", "insurance", "health", "legal", "forex"}


def _domain_length(domain: str) -> int:
    name = domain.split(".")[0]
    return len(name)


def _domain_age_years(domain: str) -> Optional[int]:
    if whois is None or os.getenv("ENABLE_WHOIS", "false").lower() != "true":
        return None
    try:
        result = whois.whois(domain)
    except Exception:
        return None
    creation_date = result.creation_date
    if isinstance(creation_date, list):
        creation_date = creation_date[0]
    if not creation_date:
        return None
    if isinstance(creation_date, str):
        try:
            creation_date = datetime.fromisoformat(creation_date)
        except ValueError:
            return None
    delta = datetime.utcnow() - creation_date
    return int(delta.days / 365)


def score_domain(domain: str, data: Dict) -> ScoreResult:
    score = 0.0
    reasons = []
    tld = domain.split(".")[-1]
    if tld == "com":
        score += 20
        reasons.append(".com bonus")

    name = domain.split(".")[0]
    name_lower = name.lower()
    if any(keyword in name_lower for keyword in HIGH_VALUE_KEYWORDS):
        score += 25
        reasons.append("high-value keyword")

    length = _domain_length(domain)
    if length <= 12:
        score += 15
        reasons.append("short length bonus")
    score -= length * 0.5
    reasons.append("length penalty")

    backlinks = data.get("backlinks")
    if backlinks is not None:
        try:
            backlinks = float(backlinks)
        except (TypeError, ValueError):
            backlinks = None
    if backlinks and backlinks > 10:
        score += (backlinks - 10) * 0.2
        reasons.append("backlinks boost")

    age_years = _domain_age_years(domain)
    if age_years and age_years >= 5:
        score += 10
        reasons.append("age bonus")

    reason = ", ".join(reasons)
    return ScoreResult(score=round(score, 2), reason=reason)


def is_rare_domain(domain: str, score: float, threshold: float = 60) -> bool:
    return _domain_length(domain) <= 6 or score >= threshold
