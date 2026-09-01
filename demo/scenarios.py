"""Scripted, presentation-ready demo scenarios — run LIVE against the real
pipeline (LLM, Nokia sandbox, Supabase) during the actual pitch, not
precomputed. See PROJECT_BRIEF.md section 4 step 6.

Currently has the structuring/velocity scenario (section 5b), since that's
what prompted agent/nodes.py::check_velocity. The other 3 canonical
scenarios from the brief (clean approve, clear block, novel-fraud-for-the-
autoencoder) are a separate piece of work, still to be added.

Run with: python demo/scenarios.py
Requires real Groq/Gemini/Nokia/Supabase keys in .env and a live network
connection — this is not the cached/offline path.
"""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.stdout.reconfigure(encoding="utf-8")

from agent.graph import process_transaction
from api.db import clear_phone_number_history, log_decision

# Sandbox behavior: this number's live SIM-swap check always reports the
# swap as having just happened (see PROJECT_BRIEF.md section 5a) — reliable
# for demonstrating the "recent swap" side of the escalation rule on demand.
STRUCTURING_PHONE_NUMBER = "+99999991000"


def run_transaction(label: str, transaction: dict) -> dict:
    print(f"\n--- {label} ---")
    print(f"  {transaction['phone_number']}  ${transaction['amount']}  hour={transaction['hour_of_day']}")

    final_state = process_transaction(transaction)
    result = final_state["result"]

    try:
        log_decision(transaction, final_state)
    except Exception as exc:
        print(f"  [warn] Supabase log failed: {exc}")

    print(
        f"  decision={result['decision']}  risk_score={result['risk_score']:.3f}  "
        f"driving_branch={result['driving_branch']}"
    )
    if result["velocity"]["escalated"]:
        print(f"  ** {result['velocity']['note']} **")

    return result


def structuring_scenario() -> None:
    """Several small, individually-boring transfers from the same number.
    Each one alone looks fine — small amount, normal hour, nothing dramatic
    — so the ML models approve the first several on their own merits. Once
    enough stack up in the same hour, check_velocity (agent/nodes.py)
    escalates the *pattern*, combined with this number's SIM swap, to a
    block — even though no single transfer in the sequence looked
    individually suspicious.

    This can't catch transaction 1 or 2 — there's nothing to see yet at
    that point. The point is capping the damage once the pattern emerges,
    not preventing the first transaction, same as real fraud/AML systems.
    """
    print("=" * 64)
    print("SCENARIO: structuring / smurfing")
    print("Several small transfers from the same number, spaced apart.")
    print("Expect: early ones approved individually — nothing to see yet.")
    print("A later one gets caught once the pattern + this number's SIM")
    print("swap cross the line together.")
    print("=" * 64)

    cleared = clear_phone_number_history(STRUCTURING_PHONE_NUMBER)
    if cleared:
        print(f"(cleared {cleared} leftover row(s) from a previous run of this scenario)")

    transfers = [
        {"amount": 45, "hour_of_day": 14, "beneficiary_novelty": 0.1},
        {"amount": 60, "hour_of_day": 14, "beneficiary_novelty": 0.1},
        {"amount": 55, "hour_of_day": 15, "beneficiary_novelty": 0.15},
        {"amount": 70, "hour_of_day": 15, "beneficiary_novelty": 0.1},
        {"amount": 65, "hour_of_day": 16, "beneficiary_novelty": 0.2},
    ]

    for i, transfer in enumerate(transfers, start=1):
        transaction = {"phone_number": STRUCTURING_PHONE_NUMBER, **transfer}
        run_transaction(f"transfer {i}/{len(transfers)}", transaction)
        time.sleep(1)  # pacing for a narrated live demo, not functionally required


def main() -> None:
    structuring_scenario()


if __name__ == "__main__":
    main()
