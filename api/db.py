"""Supabase client and audit-log writes.

Requires the `transaction_decisions` table to already exist — see the SQL
in the project notes / ask Claude Code to reprint it. This module only
inserts rows into it.
"""

import os
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

TABLE_NAME = "transaction_decisions"

_supabase_client: Client | None = None


def _get_client() -> Client:
    global _supabase_client
    if _supabase_client is None:
        url = os.getenv("SUPABASE_URL")
        key = os.getenv("SUPABASE_KEY")
        if not url or url == "your_url_here" or not key or key == "your_key_here":
            raise RuntimeError("SUPABASE_URL/SUPABASE_KEY not set — add real values to .env")
        _supabase_client = create_client(url, key)
    return _supabase_client


def insert_row(row: dict) -> dict:
    """Insert an already-built row (matching the transaction_decisions schema)
    directly — used by log_decision below and by demo/seed_dashboard.py,
    which needs to set a custom created_at for a realistic-looking feed."""
    response = _get_client().table(TABLE_NAME).insert(row).execute()
    return response.data[0]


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
    }
    return insert_row(row)


def list_decisions(limit: int = 50) -> list[dict]:
    """Most recent decisions first, for the dashboard's live feed."""
    response = (
        _get_client()
        .table(TABLE_NAME)
        .select("*")
        .order("created_at", desc=True)
        .limit(limit)
        .execute()
    )
    return response.data


def get_decision(decision_id: str) -> dict | None:
    """A single decision by id, for the transaction detail view."""
    response = _get_client().table(TABLE_NAME).select("*").eq("id", decision_id).execute()
    return response.data[0] if response.data else None


def get_recent_activity(phone_number: str, window_minutes: int = 60) -> dict:
    """Count and total amount of this phone number's own past transactions
    in the last window_minutes — the raw signal the agent's velocity-check
    node (agent/nodes.py) uses to catch structuring/smurfing (many
    individually-unremarkable transfers used to evade per-transaction
    scrutiny). Only looks at already-logged rows, so it never counts the
    transaction currently being decided."""
    cutoff = (datetime.now(timezone.utc) - timedelta(minutes=window_minutes)).isoformat()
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
        "total_amount": sum(r["amount"] for r in rows),
        "window_minutes": window_minutes,
    }


def clear_phone_number_history(phone_number: str) -> int:
    """Delete all logged rows for one phone number. Used by
    demo/scenarios.py to reset a test number before a scripted run, so the
    velocity check behaves identically on every rehearsal instead of seeing
    leftover transactions from the previous run."""
    response = _get_client().table(TABLE_NAME).delete().eq("phone_number", phone_number).execute()
    return len(response.data)
