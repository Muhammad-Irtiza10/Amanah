# FastAPI webhook endpoint — orchestrates agent -> ML -> decision

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from agent.graph import process_transaction
from api.db import clear_phone_number_history, get_decision, list_decisions, log_decision
from api.schemas import DecisionResponse, TransactionRecord, TransactionRequest
from nac.client import validate_state

app = FastAPI()

# Local dev origins are always allowed. The deployed frontend's exact origin
# isn't known until it's live, so it's read from an env var (set FRONTEND_URL
# on Render once the Vercel domain exists — no redeploy-from-source needed).
# allow_origin_regex separately covers every Vercel preview deployment
# (project-hash-team.vercel.app), which changes on every PR/push.
_allowed_origins = ["http://localhost:3000"]
if frontend_url := os.getenv("FRONTEND_URL"):
    _allowed_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/redirect")
def redirect_callback(code: str, state: str) -> dict:
    """CAMARA fast-flow OAuth callback: validates state, returns the authorization code."""
    if not validate_state(state):
        raise HTTPException(status_code=400, detail="invalid or expired state")
    return {"code": code}


@app.get("/transactions", response_model=list[TransactionRecord])
def get_transactions(limit: int = 50) -> list[dict]:
    """Most recent decisions first, for the dashboard's live feed."""
    return list_decisions(limit=limit)


@app.get("/transactions/{transaction_id}", response_model=TransactionRecord)
def get_transaction(transaction_id: str) -> dict:
    record = get_decision(transaction_id)
    if record is None:
        raise HTTPException(status_code=404, detail="transaction not found")
    return record


@app.delete("/transactions/by-phone")
def delete_transactions_by_phone(phone_number: str) -> dict:
    """Demo/testing utility: clear one phone number's transaction history —
    e.g. to reset the velocity/structuring check before a repeat demo run,
    so it behaves identically every time instead of seeing leftover
    transactions from an earlier test."""
    count = clear_phone_number_history(phone_number)
    return {"deleted": count}


@app.post("/transactions", response_model=DecisionResponse)
def assess_transaction(transaction: TransactionRequest) -> DecisionResponse:
    """Runs the full pipeline (agent -> NaC signals -> risk engine), logs the
    decision to Supabase, and returns it. A Supabase write failure doesn't
    block the response — the fraud decision matters more than the audit log
    succeeding on any single request."""
    txn = transaction.model_dump()
    final_state = process_transaction(txn)
    result = final_state["result"]

    row_id = None
    try:
        row = log_decision(txn, final_state)
        row_id = row["id"]
    except Exception as exc:
        print(f"[api/main] Supabase log failed: {exc}")

    return DecisionResponse(
        id=row_id,
        decision=result["decision"],
        risk_score=result["risk_score"],
        ensemble_proba=result["ensemble_proba"],
        anomaly_score=result["anomaly_score"],
        driving_branch=result["driving_branch"],
        signals_checked=final_state["signals_to_check"],
        signal_reasoning=final_state["signal_reasoning"],
        features=result["features"],
        explanation=result["explanation"],
        velocity=result["velocity"],
        signal_provenance=final_state.get("signal_provenance", {}),
    )
