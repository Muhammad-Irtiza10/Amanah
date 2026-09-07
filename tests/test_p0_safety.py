"""P0 Safety and Resilience Tests for Amanah.

Verifies:
1. Deterministic signal selector is used when Groq and Gemini both fail.
2. Deterministic selector returns only valid supported signal identifiers.
3. Successful Groq response takes precedence.
4. Gemini works as fallback when Groq fails.
5. Transaction processing / velocity check does not crash when Supabase is offline.
6. Offline execution works with zero / dummy credentials and mocked external dependencies.
"""

import sys
from pathlib import Path
from unittest.mock import patch

import pytest

# Ensure repository root is on sys.path
REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from agent.llm import (
    SUPPORTED_SIGNALS,
    call_llm_json,
    deterministic_signal_selector,
)
from agent.nodes import check_velocity, decide_signals
from api.db import clear_phone_number_history, get_recent_activity, insert_row


# ---------------------------------------------------------------------------
# Test 1: Deterministic fallback executes when both Groq and Gemini fail
# ---------------------------------------------------------------------------
def test_deterministic_selector_used_when_llms_fail():
    with patch("agent.llm._call_groq", side_effect=RuntimeError("Groq 503 Service Unavailable")), \
         patch("agent.llm._call_gemini", side_effect=RuntimeError("Gemini 429 Rate Limited")):
        txn = {"amount": 250.0, "hour_of_day": 14, "beneficiary_novelty": 0.1}
        result = call_llm_json("system prompt", "user prompt", transaction=txn)

        assert isinstance(result, dict)
        assert "signals" in result
        assert "reasoning" in result
        assert "Deterministic fallback used" in result["reasoning"]


# ---------------------------------------------------------------------------
# Test 2: Deterministic selector returns only valid, supported signals
# ---------------------------------------------------------------------------
@pytest.mark.parametrize(
    "txn,expected_signals",
    [
        # Lower risk: ordinary amount, normal daytime, established contact
        (
            {"amount": 100.0, "hour_of_day": 14, "beneficiary_novelty": 0.1},
            ["number_verification"],
        ),
        # Elevated risk: new beneficiary alone
        (
            {"amount": 150.0, "hour_of_day": 15, "beneficiary_novelty": 0.8},
            ["sim_swap", "device_swap", "roaming", "reachability"],
        ),
        # Elevated risk: unusual hour alone
        (
            {"amount": 100.0, "hour_of_day": 2, "beneficiary_novelty": 0.1},
            ["sim_swap", "device_swap", "roaming", "reachability"],
        ),
        # Elevated risk: elevated amount alone
        (
            {"amount": 750.0, "hour_of_day": 14, "beneficiary_novelty": 0.1},
            ["sim_swap", "device_swap", "roaming", "reachability"],
        ),
        # High risk: compounding high amount + new beneficiary + odd hour
        (
            {"amount": 2500.0, "hour_of_day": 2, "beneficiary_novelty": 0.95},
            ["sim_swap", "device_swap", "roaming", "reachability", "number_verification"],
        ),
    ],
)
def test_deterministic_selector_signal_rules(txn, expected_signals):
    result = deterministic_signal_selector(txn)

    # 1. Output structure
    assert set(result.keys()) == {"signals", "reasoning"}
    assert result["signals"] == expected_signals

    # 2. Strict validation: every signal returned MUST be in SUPPORTED_SIGNALS
    for sig in result["signals"]:
        assert sig in SUPPORTED_SIGNALS


def test_deterministic_selector_handles_empty_input():
    result = deterministic_signal_selector(None)
    assert isinstance(result, dict)
    for sig in result["signals"]:
        assert sig in SUPPORTED_SIGNALS


# ---------------------------------------------------------------------------
# Test 3: Groq response takes precedence when successful
# ---------------------------------------------------------------------------
def test_groq_takes_precedence_when_successful():
    groq_payload = '{"signals": ["sim_swap", "roaming"], "reasoning": "Groq primary decision"}'

    with patch("agent.llm._call_groq", return_value=groq_payload) as mock_groq, \
         patch("agent.llm._call_gemini") as mock_gemini:
        result = call_llm_json("system prompt", "user prompt")

        assert mock_groq.called
        assert not mock_gemini.called
        assert result["signals"] == ["sim_swap", "roaming"]
        assert result["reasoning"] == "Groq primary decision"


# ---------------------------------------------------------------------------
# Test 4: Gemini fallback activates when Groq fails
# ---------------------------------------------------------------------------
def test_gemini_fallback_when_groq_fails():
    gemini_payload = '{"signals": ["device_swap"], "reasoning": "Gemini fallback decision"}'

    with patch("agent.llm._call_groq", side_effect=RuntimeError("Groq timeout")), \
         patch("agent.llm._call_gemini", return_value=gemini_payload) as mock_gemini:
        result = call_llm_json("system prompt", "user prompt")

        assert mock_gemini.called
        assert result["signals"] == ["device_swap"]
        assert result["reasoning"] == "Gemini fallback decision"


# ---------------------------------------------------------------------------
# Test 5: Integration in decide_signals node
# ---------------------------------------------------------------------------
def test_decide_signals_node_with_offline_fallback():
    state = {
        "transaction": {
            "phone_number": "+99999991000",
            "amount": 2500.0,
            "hour_of_day": 2,
            "beneficiary_novelty": 0.95,
        }
    }

    with patch("agent.llm._call_groq", side_effect=RuntimeError("Groq offline")), \
         patch("agent.llm._call_gemini", side_effect=RuntimeError("Gemini offline")):
        updated_state = decide_signals(state)

        assert "signals_to_check" in updated_state
        assert "signal_reasoning" in updated_state
        assert len(updated_state["signals_to_check"]) > 0
        for s in updated_state["signals_to_check"]:
            assert s in SUPPORTED_SIGNALS


# ---------------------------------------------------------------------------
# Test 6: Supabase failure is non-fatal; graceful degradation works
# ---------------------------------------------------------------------------
def test_persistence_failure_non_fatal_for_velocity():
    phone = "+99999991999"
    clear_phone_number_history(phone)

    # Force Supabase client to simulate total outage
    with patch("api.db._get_client", side_effect=RuntimeError("Supabase connection refused")):
        # 1. get_recent_activity does not crash and reports unavailable
        activity = get_recent_activity(phone, window_minutes=60)
        assert activity["count"] == 0
        assert activity["status"] == "unavailable"

        # 2. check_velocity runs cleanly without throwing HTTP 500
        state = {
            "transaction": {"phone_number": phone, "amount": 100.0},
            "signals": {},
            "result": {
                "decision": "approve",
                "risk_score": 0.15,
                "driving_branch": "none",
                "features": {},
            },
        }
        res_state = check_velocity(state)
        res = res_state["result"]

        assert res["decision"] == "approve"  # ML decision preserved
        assert res["velocity"]["escalated"] is False
        assert res["velocity"]["status"] == "unavailable"
        assert "unavailable" in res["velocity"]["note"].lower()


# ---------------------------------------------------------------------------
# Test 7: Running session history tracked and evaluated when Supabase offline
# ---------------------------------------------------------------------------
def test_session_history_evaluated_when_persistence_offline():
    phone = "+99999991888"
    clear_phone_number_history(phone)

    with patch("api.db._get_client", side_effect=RuntimeError("Supabase connection refused")):
        # Insert 4 session transactions
        for _ in range(4):
            insert_row({"phone_number": phone, "amount": 50.0})

        # Activity should detect the 4 session transactions
        activity = get_recent_activity(phone, window_minutes=60)
        assert activity["count"] == 4
        assert activity["status"] == "degraded_session_only"
        assert activity["source"] == "session_local"

        # Cleanup
        clear_phone_number_history(phone)
