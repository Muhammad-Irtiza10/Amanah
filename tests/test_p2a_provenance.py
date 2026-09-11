"""P2A Provenance Tests for Nokia NaC / CAMARA Signals in Amanah.

Verifies:
1. Successful live mock yields source == "live_nac".
2. Live raises exception -> fallback succeeds -> source == "simulated_fallback".
3. Live returns {"error": ...} -> fallback succeeds -> source == "simulated_fallback".
4. Live fails AND fallback fails -> source == "unavailable" (graceful and non-fatal).
5. Number verification automated path unconditionally assigns "simulated_fallback".
6. process_transaction() end-to-end includes provenance for all requested signals.
7. Unrequested signals are absent from signal_provenance.
8. DecisionResponse and TransactionRecord parse with and without signal_provenance (backwards-compatible).
9. api/db.py preserves signal_provenance in audit logging and session fallback.
"""

import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from pydantic import ValidationError

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from agent.graph import process_transaction
from agent.nodes import _fetch_with_fallback, fetch_signals
from api.db import log_decision
from api.schemas import DecisionResponse, TransactionRecord


# ---------------------------------------------------------------------------
# Test 1: Successful live mock yields "live_nac"
# ---------------------------------------------------------------------------
def test_successful_live_mock_yields_live_nac():
    mock_live = lambda phone: {"latestSimChange": "2026-09-09T12:00:00Z"}
    mock_fallback = lambda phone: {"latestSimChange": "2026-09-08T00:00:00Z"}

    data, source = _fetch_with_fallback(mock_live, mock_fallback, "+99999991000")

    assert source == "live_nac"
    assert data == {"latestSimChange": "2026-09-09T12:00:00Z"}


# ---------------------------------------------------------------------------
# Test 2: Live raises exception -> fallback succeeds -> "simulated_fallback"
# ---------------------------------------------------------------------------
def test_live_raises_exception_falls_back_to_simulated():
    def mock_live_raising(phone):
        raise RuntimeError("Nokia NaC API timeout or network unreachable")

    mock_fallback = lambda phone: {"latestSimChange": "2026-09-08T00:00:00Z"}

    data, source = _fetch_with_fallback(mock_live_raising, mock_fallback, "+99999991000")

    assert source == "simulated_fallback"
    assert data == {"latestSimChange": "2026-09-08T00:00:00Z"}


# ---------------------------------------------------------------------------
# Test 3: Live returns error payload -> fallback succeeds -> "simulated_fallback"
# ---------------------------------------------------------------------------
def test_live_returns_error_dict_falls_back_to_simulated():
    mock_live_error = lambda phone: {"error": "http_401", "detail": "Unauthorized API key"}
    mock_fallback = lambda phone: {"roaming": True, "countryCode": 36}

    data, source = _fetch_with_fallback(mock_live_error, mock_fallback, "+99999991000")

    assert source == "simulated_fallback"
    assert data == {"roaming": True, "countryCode": 36}


# ---------------------------------------------------------------------------
# Test 4: Live fails AND fallback fails -> "unavailable" (non-fatal)
# ---------------------------------------------------------------------------
def test_double_failure_yields_unavailable():
    def mock_live_raising(phone):
        raise RuntimeError("Live connection failed")

    def mock_fallback_raising(phone):
        raise RuntimeError("Simulator database corrupted")

    data, source = _fetch_with_fallback(mock_live_raising, mock_fallback_raising, "+99999991000")

    assert source == "unavailable"
    assert data == {}

    # Verify fetch_signals safely absorbs double failure without raising uncaught exceptions
    state = {
        "transaction": {"phone_number": "+99999991000", "amount": 100, "hour_of_day": 12, "beneficiary_novelty": 0.1},
        "signals_to_check": ["sim_swap"],
    }
    with patch("agent.nodes._fetch_with_fallback", return_value=({}, "unavailable")):
        result_state = fetch_signals(state)
        assert result_state["signal_provenance"]["sim_swap"] == "unavailable"
        # sim_swap_date is omitted from signals so ML risk engine safely defaults
        assert "sim_swap_date" not in result_state["signals"]


# ---------------------------------------------------------------------------
# Test 5: Number verification automated path yields "simulated_fallback"
# ---------------------------------------------------------------------------
def test_number_verification_automated_path_yields_simulated_fallback():
    state = {
        "transaction": {
            "phone_number": "+99999991000",
            "amount": 50.0,
            "hour_of_day": 14,
            "beneficiary_novelty": 0.05,
        },
        "signals_to_check": ["number_verification"],
    }

    result = fetch_signals(state)

    assert "number_verification" in result["signal_provenance"]
    assert result["signal_provenance"]["number_verification"] == "simulated_fallback"
    assert result["signals"]["number_verification"] == {"verified": True}


# ---------------------------------------------------------------------------
# Test 6: process_transaction() end-to-end includes provenance for all requested signals
# ---------------------------------------------------------------------------
def test_process_transaction_populates_signal_provenance():
    txn = {
        "phone_number": "+99999991000",
        "amount": 2500.0,
        "hour_of_day": 2,
        "beneficiary_novelty": 0.95,
    }

    mock_llm_decision = {
        "signals": ["sim_swap", "device_swap", "roaming", "reachability", "number_verification"],
        "reasoning": "High-risk transaction requires full CAMARA network inspection.",
    }

    with patch("agent.nodes.call_llm_json", return_value=mock_llm_decision):
        final_state = process_transaction(txn)

        assert "signal_provenance" in final_state
        prov = final_state["signal_provenance"]

        # Every signal requested by the agent must have a truthful provenance entry
        for sig in mock_llm_decision["signals"]:
            assert sig in prov
            assert prov[sig] in ("live_nac", "simulated_fallback", "unavailable")

        # Number verification must specifically be simulated_fallback in automated pipeline
        assert prov["number_verification"] == "simulated_fallback"


# ---------------------------------------------------------------------------
# Test 7: Unrequested signals are absent from signal_provenance
# ---------------------------------------------------------------------------
def test_unrequested_signals_absent_from_signal_provenance():
    txn = {
        "phone_number": "+99999991001",
        "amount": 40.0,
        "hour_of_day": 12,
        "beneficiary_novelty": 0.05,
    }

    # Only one signal requested
    mock_llm_decision = {
        "signals": ["number_verification"],
        "reasoning": "Routine transaction, identity confirmation only.",
    }

    with patch("agent.nodes.call_llm_json", return_value=mock_llm_decision):
        final_state = process_transaction(txn)
        prov = final_state.get("signal_provenance", {})

        assert "number_verification" in prov
        assert "sim_swap" not in prov
        assert "device_swap" not in prov
        assert "roaming" not in prov
        assert "reachability" not in prov


# ---------------------------------------------------------------------------
# Test 8: DecisionResponse and TransactionRecord parse with & without provenance
# ---------------------------------------------------------------------------
def test_schema_backwards_compatibility():
    base_payload = {
        "decision": "approve",
        "risk_score": 0.015,
        "ensemble_proba": 0.002,
        "anomaly_score": 0.015,
        "driving_branch": "none",
        "signals_checked": ["sim_swap", "roaming"],
        "signal_reasoning": "Standard routine evaluation",
        "features": {"amount": 100.0, "sim_swap_recency_hours": 720.0},
        "explanation": {
            "ensemble": {
                "base_value": 0.05,
                "contributions": {"amount": -0.01},
                "ranked_features": [("amount", -0.01)],
            },
            "autoencoder": {
                "total_error": 0.02,
                "threshold": 0.08,
                "is_anomaly": False,
                "contributions": {"amount": 0.005},
                "ranked_features": [("amount", 0.005)],
            },
        },
        "velocity": {
            "count": 1,
            "window_minutes": 60,
            "total_amount": 100.0,
            "escalated": False,
            "note": None,
            "status": "available",
        },
    }

    # Case A: Legacy payload without signal_provenance
    legacy_resp = DecisionResponse(**base_payload)
    assert legacy_resp.signal_provenance == {}

    # Case B: Modern payload with signal_provenance
    modern_payload = {
        **base_payload,
        "signal_provenance": {
            "sim_swap": "simulated_fallback",
            "roaming": "live_nac",
        },
    }
    modern_resp = DecisionResponse(**modern_payload)
    assert modern_resp.signal_provenance == {
        "sim_swap": "simulated_fallback",
        "roaming": "live_nac",
    }

    # Case C: TransactionRecord inherits provenance
    record_payload = {
        **modern_payload,
        "id": "txn-test-uuid-123",
        "created_at": "2026-09-09T21:00:00Z",
        "phone_number": "+99999991000",
        "amount": 100.0,
        "hour_of_day": 14,
        "beneficiary_novelty": 0.1,
    }
    record = TransactionRecord(**record_payload)
    assert record.signal_provenance == {
        "sim_swap": "simulated_fallback",
        "roaming": "live_nac",
    }

    # Case D: Validation failure on invalid vocabulary
    invalid_payload = {
        **base_payload,
        "signal_provenance": {"sim_swap": "invalid_source_string"},
    }
    with pytest.raises(ValidationError):
        DecisionResponse(**invalid_payload)


# ---------------------------------------------------------------------------
# Test 9: api/db.py log_decision preserves signal_provenance
# ---------------------------------------------------------------------------
def test_log_decision_preserves_signal_provenance():
    txn = {
        "phone_number": "+99999991888",
        "amount": 350.0,
        "hour_of_day": 16,
        "beneficiary_novelty": 0.2,
    }
    agent_state = {
        "signals_to_check": ["sim_swap"],
        "signal_reasoning": "Verification check",
        "signal_provenance": {"sim_swap": "simulated_fallback"},
        "result": {
            "decision": "approve",
            "risk_score": 0.05,
            "ensemble_proba": 0.01,
            "anomaly_score": 0.05,
            "driving_branch": "none",
            "features": {"amount": 350.0},
            "explanation": {
                "ensemble": {"base_value": 0.05, "contributions": {}, "ranked_features": []},
                "autoencoder": {"total_error": 0.01, "threshold": 0.08, "is_anomaly": False, "contributions": {}, "ranked_features": []},
            },
            "velocity": {
                "count": 1,
                "window_minutes": 60,
                "total_amount": 350.0,
                "escalated": False,
                "note": None,
                "status": "available",
            },
        },
    }

    logged_row = log_decision(txn, agent_state)
    assert "signal_provenance" in logged_row
    assert logged_row["signal_provenance"] == {"sim_swap": "simulated_fallback"}


# ---------------------------------------------------------------------------
# Test 10: Unrelated DB error does NOT trigger missing-column retry
# ---------------------------------------------------------------------------
def test_unrelated_db_error_does_not_trigger_column_retry():
    from unittest.mock import MagicMock
    from api.db import insert_row

    mock_client = MagicMock()
    # Mock insert raising an auth/permission error unrelated to columns
    mock_client.table.return_value.insert.side_effect = RuntimeError("JWT expired / 401 Unauthorized")

    with patch("api.db._get_client", return_value=mock_client):
        test_row = {
            "phone_number": "+99999991000",
            "amount": 100.0,
            "signal_provenance": {"sim_swap": "live_nac"},
        }
        res = insert_row(test_row)

        # Must NOT call insert a second time (only 1 attempt made)
        assert mock_client.table.return_value.insert.call_count == 1
        # Degraded safely to local session history
        assert res["phone_number"] == "+99999991000"
        assert res["signal_provenance"] == {"sim_swap": "live_nac"}


# ---------------------------------------------------------------------------
# Test 11: Missing column error triggers retry without signal_provenance
# ---------------------------------------------------------------------------
def test_missing_column_db_error_triggers_retry_without_provenance():
    from unittest.mock import MagicMock
    from api.db import insert_row

    mock_client = MagicMock()
    # First call raises column not found error (PGRST204)
    missing_col_error = RuntimeError(
        "Could not find the 'signal_provenance' column of 'transaction_decisions' in the schema cache (PGRST204)"
    )
    # Second call succeeds
    mock_success_res = MagicMock()
    mock_success_res.execute.return_value.data = [{"id": "remote-uuid", "amount": 100.0}]

    mock_client.table.return_value.insert.side_effect = [
        missing_col_error,
        mock_success_res,
    ]

    with patch("api.db._get_client", return_value=mock_client):
        test_row = {
            "phone_number": "+99999991000",
            "amount": 100.0,
            "signal_provenance": {"sim_swap": "live_nac"},
        }
        res = insert_row(test_row)

        # Must have made 2 attempts: first with full row, second without signal_provenance
        assert mock_client.table.return_value.insert.call_count == 2
        second_call_arg = mock_client.table.return_value.insert.call_args_list[1][0][0]
        assert "signal_provenance" not in second_call_arg
        # Returned dictionary preserves local signal_provenance
        assert res["signal_provenance"] == {"sim_swap": "live_nac"}


# ---------------------------------------------------------------------------
# Test 12: Malformed live result does not incorrectly become live_nac
# ---------------------------------------------------------------------------
def test_malformed_live_result_does_not_become_live_nac():
    # Empty dictionary
    data_empty, source_empty = _fetch_with_fallback(
        lambda p: {},
        lambda p: {"latestSimChange": "2026-09-08T00:00:00Z"},
        "+99999991000",
    )
    assert source_empty == "simulated_fallback"

    # Dictionary without recognized CAMARA fields
    data_junk, source_junk = _fetch_with_fallback(
        lambda p: {"status": "ok", "unexpected_field": 123},
        lambda p: {"roaming": False},
        "+99999991000",
    )
    assert source_junk == "simulated_fallback"

    # Both live and fallback return junk -> unavailable
    data_unavail, source_unavail = _fetch_with_fallback(
        lambda p: {"status": "unknown"},
        lambda p: {"unrecognized": True},
        "+99999991000",
    )
    assert source_unavail == "unavailable"
    assert data_unavail == {}


# ---------------------------------------------------------------------------
# Test 13: Unavailable signal preserves benign ML default scoring
# ---------------------------------------------------------------------------
def test_unavailable_signal_preserves_ml_default_scoring():
    from ml.risk_engine import (
        DEFAULT_DEVICE_SWAP_RECENCY_HOURS,
        DEFAULT_REACHABLE,
        DEFAULT_ROAMING,
        DEFAULT_SIM_SWAP_RECENCY_HOURS,
        build_feature_row,
    )

    txn = {"amount": 100.0, "hour_of_day": 14, "beneficiary_novelty": 0.1}

    # If all signals double-failed and were marked unavailable, signals dict is empty
    unavailable_signals = {}
    row = build_feature_row(txn, unavailable_signals)

    # Must match existing pre-P2A default values exactly
    assert row["sim_swap_recency_hours"] == DEFAULT_SIM_SWAP_RECENCY_HOURS
    assert row["device_swap_recency_hours"] == DEFAULT_DEVICE_SWAP_RECENCY_HOURS
    assert row["roaming"] == int(DEFAULT_ROAMING)
    assert row["reachable"] == int(DEFAULT_REACHABLE)
