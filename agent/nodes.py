"""Individual LangGraph nodes for the Amanah orchestration agent.

decide_signals: the LLM (via agent/llm.py) looks at the transaction and
picks which of the 5 CAMARA signals are worth checking — a real decision,
not a hardcoded rule, per PROJECT_BRIEF.md section 2's requirement that the
agent orchestrate the APIs rather than just exposing them as buttons.

fetch_signals: calls nac/client.py for whatever signals were picked, falling
back to nac/cache_fallback.py per signal if the live call errors — the
"graceful degradation" behavior from section 5a. Number Verification is the
one exception: it always uses the cached result, since its live flow needs a
real browser OAuth redirect that can't run inside an automated pipeline
(also per section 5a).

run_risk_engine: hands the transaction + collected signals to
ml/risk_engine.py for the actual decision.

check_velocity: a rule-based escalation layer run after the ML decision,
for structuring/smurfing — many individually-unremarkable transfers from
the same number used to evade per-transaction scrutiny. Each transfer alone
can look clean, so this can't stop the first one or two, but it caps the
damage by escalating once a pattern shows up. See its docstring for the
escalation rules; it only ever makes a decision more severe, never less.
"""

import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from agent.llm import call_llm_json
from api.db import get_recent_activity
from ml.risk_engine import (
    APPROVE_THRESHOLD,
    BLOCK_THRESHOLD,
    DEFAULT_DEVICE_SWAP_RECENCY_HOURS,
    DEFAULT_SIM_SWAP_RECENCY_HOURS,
    assess_transaction,
)
from nac import cache_fallback
from nac import client as nac_client

SIGNAL_NAMES = ["sim_swap", "number_verification", "device_swap", "roaming", "reachability"]

# Structuring/smurfing detection: several windows, not just one — an
# attacker pacing transfers a few hours apart (instead of minutes apart)
# would slip past a single short window entirely. Escalation fires if ANY
# window's threshold is crossed, so an attacker has to stay under all of
# them at once. Thresholds grow sub-linearly with window size: sustained
# activity becomes more plausible the longer the window (e.g. a few
# transfers to different family members over a week is normal; the same
# count within an hour isn't), so the count allowed doesn't scale 1:1 with
# time. Checked shortest-first, since a short-window trip is the more
# urgent signal. Very slow drips (many days apart) are partly self-limiting
# anyway — the account owner would likely notice their own statement — but
# the 7-day window still catches what that can't: damage done before
# anyone looks.
VELOCITY_RULES = [
    (60, 3),  # more than 3 in the last hour — a fast burst
    (24 * 60, 6),  # more than 6 in the last day — spread across the day
    (7 * 24 * 60, 10),  # more than 10 in the last week — a slow drip
]

# Deliberately lenient ("even a low-confidence one") — an attacker doing
# structuring waits past the ensemble's "very recent swap" window (its
# obvious-fraud training data used 0-48h) specifically to avoid the ML
# catching a single transaction outright. A week-long lookback still catches
# that deliberate delay.
RECENT_SWAP_HOURS = 168

_SEVERITY = {"approve": 0, "step-up": 1, "block": 2}

_DECIDE_SYSTEM_PROMPT = """You are a fraud-prevention orchestration agent for Amanah, a system \
protecting remittance and pilgrim mobile-money transfers in MENA. Given a transaction, decide \
which of these 5 telecom network signals are worth checking. Checking a signal costs time and a \
live API call, so only pick what's actually relevant to this transaction's risk.

Signals available:
- sim_swap: was the SIM card recently swapped? (strong fraud indicator if recent + risky transaction)
- number_verification: does the phone number match the currently active SIM? (identity check)
- device_swap: was the physical device recently swapped?
- roaming: is the device currently roaming internationally?
- reachability: is the device currently reachable via SMS/data?

A small transfer to a known beneficiary might only need number_verification. A large transfer to \
a brand-new beneficiary at an odd hour should get the full sweep.

Concrete risk thresholds, calibrated against the risk model's training data — use these, don't \
estimate your own: \
- amount >= $500: elevated risk. Check number_verification and reachability at minimum; add \
sim_swap, device_swap, or roaming only if something else about the transaction points to them \
specifically (odd hour, new beneficiary, etc.) — don't add every signal just because the amount \
is elevated. \
- amount >= $1500 AND (beneficiary_novelty >= 0.5 OR hour_of_day is before 6 or 23+): high risk. \
Do the full sweep (all 5 signals). \
- Otherwise (amount under $500, established beneficiary, normal hour): this is genuinely low \
risk — number_verification alone is usually enough. Don't over-check a clean transaction just to \
be thorough.

Respond with strict JSON only, no other text: \
{"signals": [list of signal names to check, from the 5 above], "reasoning": "one sentence why"}
"""


def decide_signals(state: dict) -> dict:
    txn = state["transaction"]
    user_prompt = (
        f"Transaction: amount={txn['amount']}, hour_of_day={txn['hour_of_day']}, "
        f"beneficiary_novelty={txn['beneficiary_novelty']} (0=long-established beneficiary, "
        f"1=brand new beneficiary). Which signals should be checked?"
    )
    result = call_llm_json(_DECIDE_SYSTEM_PROMPT, user_prompt, transaction=txn)
    signals = [s for s in result.get("signals", []) if s in SIGNAL_NAMES]
    return {**state, "signals_to_check": signals, "signal_reasoning": result.get("reasoning", "")}


_USABLE_CAMARA_KEYS = {"latestSimChange", "swapped", "latestDeviceChange", "roaming", "reachable"}


def _is_usable_signal_payload(data: object) -> bool:
    """Validate that a signal response is a non-empty dict without an error field
    and containing at least one recognized CAMARA evidence attribute."""
    if not isinstance(data, dict) or not data or "error" in data:
        return False
    return any(k in data for k in _USABLE_CAMARA_KEYS)


def _fetch_with_fallback(live_fn, cache_fn, phone_number: str) -> tuple[dict, str]:
    """Try the live NaC call; fall back to the simulator response if it errors
    or returns an unusable/error/malformed payload.
    Returns (data, source) where source is 'live_nac', 'simulated_fallback', or 'unavailable'.
    """
    try:
        live_result = live_fn(phone_number)
        if _is_usable_signal_payload(live_result):
            return live_result, "live_nac"
    except Exception:
        pass

    try:
        cache_result = cache_fn(phone_number)
        if _is_usable_signal_payload(cache_result):
            return cache_result, "simulated_fallback"
    except Exception:
        pass

    return {}, "unavailable"


_FETCHERS = {
    "sim_swap": (nac_client.get_sim_swap_date, cache_fallback.get_sim_swap_date_cached, "sim_swap_date"),
    "device_swap": (nac_client.get_device_swap_date, cache_fallback.get_device_swap_date_cached, "device_swap_date"),
    "roaming": (nac_client.check_roaming_status, cache_fallback.check_roaming_status_cached, "roaming"),
    "reachability": (nac_client.check_reachability, cache_fallback.check_reachability_cached, "reachability"),
}


def fetch_signals(state: dict) -> dict:
    phone_number = state["transaction"]["phone_number"]
    signals = {}
    signal_provenance = {}

    for name in state.get("signals_to_check", []):
        if name == "number_verification":
            try:
                verified = cache_fallback.verify_number_cached(phone_number)
                signals["number_verification"] = {"verified": verified}
                signal_provenance["number_verification"] = "simulated_fallback"
            except Exception:
                signals["number_verification"] = {"verified": False}
                signal_provenance["number_verification"] = "unavailable"
            continue
        if name not in _FETCHERS:
            continue
        live_fn, cache_fn, result_key = _FETCHERS[name]
        data, source = _fetch_with_fallback(live_fn, cache_fn, phone_number)
        if source != "unavailable" and data:
            signals[result_key] = data
        signal_provenance[name] = source

    return {**state, "signals": signals, "signal_provenance": signal_provenance}


def run_risk_engine(state: dict) -> dict:
    result = assess_transaction(state["transaction"], state["signals"])
    return {**state, "result": result}


def _describe_window(window_minutes: int) -> str:
    if window_minutes < 60:
        return f"{window_minutes} minutes"
    if window_minutes % (24 * 60) == 0:
        days = window_minutes // (24 * 60)
        return f"{days} day{'s' if days != 1 else ''}"
    if window_minutes % 60 == 0:
        hours = window_minutes // 60
        return f"{hours} hour{'s' if hours != 1 else ''}"
    return f"{window_minutes / 60:.1f} hours"


def _hours_since_iso(iso_timestamp: str) -> float:
    changed_at = datetime.fromisoformat(iso_timestamp)
    if changed_at.tzinfo is None:
        changed_at = changed_at.replace(tzinfo=timezone.utc)
    return max((datetime.now(timezone.utc) - changed_at).total_seconds() / 3600, 0.0)


def check_velocity(state: dict) -> dict:
    """Rule-based escalation for structuring/smurfing, run after the ML
    decision. A single transfer that's individually small/normal-looking
    will sail through the ML models — that's correct, it *is* individually
    unremarkable. This node instead watches for the pattern: many such
    transfers from the same number, checked across several time windows
    (VELOCITY_RULES) rather than just one — an attacker pacing transfers a
    few hours apart instead of minutes apart would otherwise slip past a
    single short window entirely.

    It can't stop the first transaction or two in a structuring attack —
    there's nothing to see yet at that point — but it caps the damage by
    escalating once the pattern shows up, same as real fraud systems do.

    Escalation rule (severity only ever goes up, never down — the ML
    models' own verdict is never weakened):
    - elevated transaction count/volume + a recent-ish SIM/device swap on
      this number -> escalate hard, straight to block, even if this
      specific transaction's own risk score was low.
    - elevated count/volume alone, no swap signal -> escalate to step-up
      only, not block, since fast-but-legitimate activity exists (e.g. a
      shopkeeper settling several bills back to back).

    One extra step beyond a literal reading of "recent swap": if the agent
    (decide_signals) judged this transaction too unremarkable to bother
    checking SIM/device swap, that's exactly the blind spot a patient
    attacker would exploit — keep every individual transfer boring enough
    that the agent never checks. So once velocity is already elevated, this
    node checks SIM/device swap live regardless of what the agent originally
    decided, rather than trusting a "not checked" default.
    """
    phone_number = state["transaction"]["phone_number"]
    result = state["result"]

    # Check each window, shortest first; use the first one that's elevated.
    triggered = None
    shortest_activity = None
    for window_minutes, count_threshold in VELOCITY_RULES:
        activity = get_recent_activity(phone_number, window_minutes=window_minutes)
        if shortest_activity is None:
            shortest_activity = (activity, window_minutes)
        if activity["count"] > count_threshold:
            triggered = (activity, window_minutes)
            break

    if triggered is None:
        activity, window_minutes = shortest_activity
        if activity.get("status") == "unavailable":
            result["velocity"] = {
                "count": 0,
                "window_minutes": window_minutes,
                "total_amount": 0.0,
                "escalated": False,
                "note": "Historical velocity unavailable (persistence offline).",
                "status": "unavailable",
            }
            return {**state, "result": result}

        session_note = (
            "Evaluated on current-session history only (persistence offline)."
            if activity.get("status") == "degraded_session_only"
            else None
        )
        result["velocity"] = {
            "count": activity["count"],
            "window_minutes": window_minutes,
            "total_amount": activity["total_amount"],
            "escalated": False,
            "note": session_note,
            "status": activity.get("status", "available"),
        }
        return {**state, "result": result}

    activity, window_minutes = triggered
    window_desc = _describe_window(window_minutes)
    status = activity.get("status", "available")
    history_label = " [session history]" if status == "degraded_session_only" else ""
    velocity_info = {
        "count": activity["count"],
        "window_minutes": window_minutes,
        "total_amount": activity["total_amount"],
        "escalated": False,
        "note": None,
        "status": status,
    }

    features = result["features"]
    signals = state["signals"]

    sim_recency = features.get("sim_swap_recency_hours", DEFAULT_SIM_SWAP_RECENCY_HOURS)
    device_recency = features.get("device_swap_recency_hours", DEFAULT_DEVICE_SWAP_RECENCY_HOURS)

    if "sim_swap_date" not in signals:
        sim_result, _ = _fetch_with_fallback(
            nac_client.get_sim_swap_date, cache_fallback.get_sim_swap_date_cached, phone_number
        )
        if "latestSimChange" in sim_result:
            sim_recency = _hours_since_iso(sim_result["latestSimChange"])
    if "device_swap_date" not in signals:
        device_result, _ = _fetch_with_fallback(
            nac_client.get_device_swap_date, cache_fallback.get_device_swap_date_cached, phone_number
        )
        if "latestDeviceChange" in device_result:
            device_recency = _hours_since_iso(device_result["latestDeviceChange"])

    has_recent_swap = sim_recency < RECENT_SWAP_HOURS or device_recency < RECENT_SWAP_HOURS

    if has_recent_swap:
        velocity_decision = "block"
        swap_desc = (
            f"SIM swap {sim_recency:.0f}h ago"
            if sim_recency < RECENT_SWAP_HOURS
            else f"device change {device_recency:.0f}h ago"
        )
        note = f"{activity['count']} transactions in {window_desc} + {swap_desc} — escalated to block{history_label}"
    else:
        velocity_decision = "step-up"
        note = f"{activity['count']} transactions in {window_desc} — escalated to step-up{history_label}"

    if _SEVERITY[velocity_decision] > _SEVERITY[result["decision"]]:
        result["decision"] = velocity_decision
        result["driving_branch"] = "velocity"
        result["risk_score"] = max(
            result["risk_score"],
            BLOCK_THRESHOLD if velocity_decision == "block" else APPROVE_THRESHOLD,
        )
        velocity_info["escalated"] = True
        velocity_info["note"] = note

    result["velocity"] = velocity_info
    return {**state, "result": result}
