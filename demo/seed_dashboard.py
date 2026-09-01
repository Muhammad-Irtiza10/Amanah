"""Pre-populate the dashboard with realistic demo data.

Samples rows from ml/data/synthetic_transactions.csv, runs each through the
*real* trained ensemble + autoencoder (ml/risk_engine.assess_feature_row —
no network calls, no LLM), and writes the resulting decisions to Supabase
with a spread of realistic timestamps so the live feed and analytics don't
look like an empty/single-row demo.

This does NOT go through the live agent pipeline (no Groq/Gemini/Nokia
calls) — it's meant to be fast and free to re-run, purely to backfill
dashboard content. For the curated, presentation-ready story (a handful of
scenarios run live), see demo/scenarios.py.

Run with: python demo/seed_dashboard.py [--n 60]
"""

import argparse
import random
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from api.db import insert_row
from ml.risk_engine import assess_feature_row, score_feature_row
from ml.train_ensemble import FEATURE_COLUMNS

DATA_PATH = Path(__file__).resolve().parent.parent / "ml" / "data" / "synthetic_transactions.csv"

# Livelier than the real ~93/4.2/2.8 split in the synthetic dataset — a demo
# feed that's 93% "approve" with nothing else visible for a while is boring.
FRAUD_TYPE_WEIGHTS = {"none": 0.65, "obvious": 0.22, "novel": 0.13}

# Step-up decisions are a genuinely narrow band (~5% of transactions under
# the calibrated risk engine — see REFINEMENT_BACKLOG.md), so a plain random
# sample of ~60-70 rows can easily land zero of them. Score a larger
# candidate pool first (cheap — no SHAP) and select toward this mix instead
# of leaving that bucket empty in the demo.
CANDIDATE_POOL_MULTIPLIER = 30
TARGET_DECISION_MIX = {"approve": 0.55, "step-up": 0.15, "block": 0.30}

PHONE_FORMATS = [
    ("+9665", 8),  # Saudi Arabia
    ("+9715", 8),  # UAE
    ("+2010", 8),  # Egypt
    ("+9627", 8),  # Jordan
    ("+9230", 8),  # Pakistan
    ("+6281", 9),  # Indonesia
    ("+8801", 8),  # Bangladesh
    ("+9199", 8),  # India
]

FEATURE_LABELS = {
    "amount": "transfer amount",
    "hour_of_day": "transaction time",
    "beneficiary_novelty": "beneficiary novelty",
    "sim_swap_recency_hours": "SIM swap recency",
    "roaming": "roaming status",
    "device_swap_recency_hours": "device swap recency",
    "reachable": "device reachability",
}


def _random_phone_number(rng: random.Random) -> str:
    prefix, n_digits = rng.choice(PHONE_FORMATS)
    suffix = "".join(str(rng.randint(0, 9)) for _ in range(n_digits))
    return prefix + suffix


def _random_created_at(rng: random.Random) -> str:
    # Skewed toward recent, with a tail back to ~10 days ago.
    days_ago = rng.betavariate(1.5, 5) * 10
    jitter_seconds = rng.randint(0, 86400)
    when = datetime.now(timezone.utc) - timedelta(days=days_ago, seconds=jitter_seconds)
    return when.isoformat()


def _reasoning_text(decision: str, top_feature: str) -> str:
    label = FEATURE_LABELS.get(top_feature, top_feature)
    if decision == "approve":
        return f"Transaction matches normal patterns; {label} was the strongest signal reviewed."
    if decision == "step-up":
        return f"Moderate risk flagged via {label}; requesting additional verification."
    return f"High risk flagged, primarily driven by {label}."


def _signals_checked(rng: random.Random) -> list[str]:
    checked = ["sim_swap", "device_swap", "roaming", "reachability"]
    if rng.random() < 0.4:
        checked.append("number_verification")
    return checked


def _sample_candidate_pool(pool_size: int, seed: int) -> pd.DataFrame:
    df = pd.read_csv(DATA_PATH)
    df["roaming"] = df["roaming"].astype(int)
    df["reachable"] = df["reachable"].astype(int)

    counts = {k: round(pool_size * w) for k, w in FRAUD_TYPE_WEIGHTS.items()}

    parts = []
    for fraud_type, count in counts.items():
        pool = df[df["fraud_type"] == fraud_type]
        parts.append(pool.sample(n=min(count, len(pool)), random_state=seed))
    return pd.concat(parts, ignore_index=True)


def select_rows(n: int, seed: int) -> pd.DataFrame:
    """Score a larger candidate pool (fast — no SHAP) and select toward
    TARGET_DECISION_MIX, so rare bands like step-up aren't left empty."""
    candidates = _sample_candidate_pool(n * CANDIDATE_POOL_MULTIPLIER, seed)

    decisions = [
        score_feature_row({col: record[col] for col in FEATURE_COLUMNS})["decision"]
        for _, record in candidates.iterrows()
    ]
    candidates = candidates.copy()
    candidates["_decision"] = decisions

    targets = {k: round(n * w) for k, w in TARGET_DECISION_MIX.items()}
    selected_parts = []
    for decision, target_count in targets.items():
        bucket = candidates[candidates["_decision"] == decision]
        take = min(target_count, len(bucket))
        if take > 0:
            selected_parts.append(bucket.sample(n=take, random_state=seed))
        if take < target_count:
            print(f"  note: wanted {target_count} '{decision}' rows, only found {take} in the candidate pool")

    selected = pd.concat(selected_parts, ignore_index=True)
    return selected.drop(columns=["_decision"]).sample(frac=1, random_state=seed).reset_index(drop=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the dashboard with demo data.")
    parser.add_argument("--n", type=int, default=60)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()

    rng = random.Random(args.seed)
    print(f"Scanning a candidate pool for {args.n} transactions with a good decision mix...")
    sampled = select_rows(args.n, args.seed)

    print(f"Seeding {len(sampled)} transactions...")
    decision_counts = {"approve": 0, "step-up": 0, "block": 0}

    for _, record in sampled.iterrows():
        feature_row = {col: record[col] for col in FEATURE_COLUMNS}
        result = assess_feature_row(feature_row)

        top_feature = result["explanation"]["ensemble"]["ranked_features"][0][0]

        row = {
            "phone_number": _random_phone_number(rng),
            "amount": feature_row["amount"],
            "hour_of_day": feature_row["hour_of_day"],
            "beneficiary_novelty": feature_row["beneficiary_novelty"],
            "decision": result["decision"],
            "risk_score": result["risk_score"],
            "ensemble_proba": result["ensemble_proba"],
            "anomaly_score": result["anomaly_score"],
            "driving_branch": result["driving_branch"],
            "signals_checked": _signals_checked(rng),
            "signal_reasoning": _reasoning_text(result["decision"], top_feature),
            "features": result["features"],
            "explanation": result["explanation"],
            "created_at": _random_created_at(rng),
            # Bulk seed data uses mostly-unique random phone numbers, so it
            # never exercises the velocity/structuring check — that needs a
            # real sequence of transactions from the *same* number, which is
            # what demo/scenarios.py's structuring scenario does instead.
            "velocity": {
                "count": 1,
                "window_minutes": 60,
                "total_amount": feature_row["amount"],
                "escalated": False,
                "note": None,
            },
        }
        insert_row(row)
        decision_counts[result["decision"]] += 1

    print(f"Done. Decisions: {decision_counts}")


if __name__ == "__main__":
    main()
