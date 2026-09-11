"""Supabase client and audit-log writes with resilient local session degradation.

Requires the `transaction_decisions` table to already exist in Supabase when online.
If Supabase is temporarily unreachable, down, or credentials are unconfigured,
the module maintains local in-memory session history so transaction processing,
demo history, and velocity analysis degrade gracefully without crashing.
"""

import os
import uuid
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv

load_dotenv()

TABLE_NAME = "transaction_decisions"

_supabase_client = None

# Process-local session history for graceful degradation when Supabase is offline.
# Maintains transactions recorded during the current server lifecycle.
_SESSION_HISTORY: list[dict] = []


def _get_client():
    global _supabase_client
    if _supabase_client is None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_KEY")
        if not url or url == "your_url_here" or not key or key == "your_key_here":
            raise RuntimeError("SUPABASE_URL/SUPABASE_KEY not set — add real values to .env")
        from supabase import create_client

        _supabase_client = create_client(url, key)
    return _supabase_client


def insert_row(row: dict) -> dict:
    """Insert an already-built row directly into Supabase if available,
    while always capturing it in local in-memory session history for graceful degradation."""
    local_row = dict(row)
    if "id" not in local_row or not local_row["id"]:
        local_row["id"] = str(uuid.uuid4())
    if "created_at" not in local_row or not local_row["created_at"]:
        local_row["created_at"] = datetime.now(timezone.utc).isoformat()

    # Track in local running-session history
    _SESSION_HISTORY.insert(0, local_row)

    try:
        client = _get_client()
        try:
            response = client.table(TABLE_NAME).insert(row).execute()
            return response.data[0]
        except Exception as insert_exc:
            # The compatibility retry must ONLY trigger when the database error
            # specifically indicates that the remote schema does not recognize the
            # 'signal_provenance' column (e.g. PostgREST PGRST204 or Postgres 42703).
            # Arbitrary failures (auth, permissions, network, timeouts) must NOT retry.
            err_msg = str(insert_exc).lower()
            is_missing_column = (
                "signal_provenance" in err_msg
                and any(t in err_msg for t in ["column", "schema cache", "could not find", "pgrst204", "42703"])
            )
            if is_missing_column and "signal_provenance" in row:
                retry_row = {k: v for k, v in row.items() if k != "signal_provenance"}
                try:
                    retry_res = client.table(TABLE_NAME).insert(retry_row).execute()
                    saved = dict(retry_res.data[0])
                    saved["signal_provenance"] = row["signal_provenance"]
                    return saved
                except Exception:
                    pass
            raise insert_exc
    except Exception as exc:
        print(f"[api/db] Supabase insert failed ({exc.__class__.__name__}); stored in local session history")
        return local_row


def log_decision(transaction: dict, agent_state: dict) -> dict:
    """Write one transaction's decision to the audit-log table. Returns the inserted row."""
    result = agent_state["result"]
    row = {
        "phone_number": transaction["phone_number"],
        "amount": transaction["amount"],
        "hour_of_day": transaction["hour_of_day"],
        "beneficiary_novelty": transaction["beneficiary_novelty"],
        "decision": result["decision"],
        "risk_score": result["risk_score"],
        "ensemble_proba": result["ensemble_proba"],
        "anomaly_score": result["anomaly_score"],
        "driving_branch": result["driving_branch"],
        "signals_checked": agent_state["signals_to_check"],
        "signal_reasoning": agent_state["signal_reasoning"],
        "features": result["features"],
        "explanation": result["explanation"],
        "velocity": result["velocity"],
        "signal_provenance": agent_state.get("signal_provenance", {}),
    }
    return insert_row(row)


def list_decisions(limit: int = 50) -> list[dict]:
    """Most recent decisions first, for the dashboard's live feed."""
    try:
        response = (
            _get_client()
            .table(TABLE_NAME)
            .select("*")
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return response.data
    except Exception as exc:
        print(f"[api/db] Supabase list_decisions failed ({exc.__class__.__name__}); returning local session history")
        return _SESSION_HISTORY[:limit]


def get_decision(decision_id: str) -> dict | None:
    """A single decision by id, for the transaction detail view."""
    try:
        response = _get_client().table(TABLE_NAME).select("*").eq("id", decision_id).execute()
        return response.data[0] if response.data else None
    except Exception as exc:
        print(f"[api/db] Supabase get_decision failed ({exc.__class__.__name__}); searching local session history")
        for r in _SESSION_HISTORY:
            if r.get("id") == decision_id:
                return r
        return None


def get_recent_activity(phone_number: str, window_minutes: int = 60) -> dict:
    """Count and total amount of this phone number's own past transactions
    in the last window_minutes.

    If Supabase is healthy: queries persistent transaction_decisions.
    If Supabase is unavailable: gracefully degrades to evaluating transactions recorded
    during the current running session, or marks history as unavailable if no session
    activity exists. Never raises an uncaught exception.
    """
    cutoff_dt = datetime.now(timezone.utc) - timedelta(minutes=window_minutes)
    cutoff = cutoff_dt.isoformat()

    try:
        response = (
            _get_client()
            .table(TABLE_NAME)
            .select("amount, created_at")
            .eq("phone_number", phone_number)
            .gte("created_at", cutoff)
            .execute()
        )
        rows = response.data
        return {
            "count": len(rows),
            "total_amount": sum(float(r["amount"]) for r in rows),
            "window_minutes": window_minutes,
            "status": "available",
            "source": "persistent",
        }
    except Exception as exc:
        print(
            f"[api/db] Supabase get_recent_activity unavailable ({exc.__class__.__name__}); "
            f"checking local running session history"
        )
        session_matches = []
        for r in _SESSION_HISTORY:
            if r.get("phone_number") == phone_number:
                created_str = r.get("created_at")
                if created_str:
                    try:
                        r_dt = datetime.fromisoformat(created_str)
                        if r_dt.tzinfo is None:
                            r_dt = r_dt.replace(tzinfo=timezone.utc)
                        if r_dt >= cutoff_dt:
                            session_matches.append(r)
                    except ValueError:
                        pass

        if session_matches:
            return {
                "count": len(session_matches),
                "total_amount": sum(float(r.get("amount", 0.0)) for r in session_matches),
                "window_minutes": window_minutes,
                "status": "degraded_session_only",
                "source": "session_local",
            }
        else:
            return {
                "count": 0,
                "total_amount": 0.0,
                "window_minutes": window_minutes,
                "status": "unavailable",
                "source": "unavailable",
            }


def clear_phone_number_history(phone_number: str) -> int:
    """Delete all logged rows for one phone number. Clears both Supabase (if online)
    and local in-memory session history."""
    global _SESSION_HISTORY
    session_deleted = len([r for r in _SESSION_HISTORY if r.get("phone_number") == phone_number])
    _SESSION_HISTORY = [r for r in _SESSION_HISTORY if r.get("phone_number") != phone_number]
    try:
        response = _get_client().table(TABLE_NAME).delete().eq("phone_number", phone_number).execute()
        return len(response.data)
    except Exception as exc:
        print(
            f"[api/db] Supabase clear_phone_number_history failed ({exc.__class__.__name__}); "
            f"cleared {session_deleted} local session rows"
        )
        return session_deleted
