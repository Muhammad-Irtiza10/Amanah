"""Combines the supervised ensemble and unsupervised autoencoder branches
into one risk score, thresholds into approve/step-up/block, and attaches
the explanation from each branch.

Per PROJECT_BRIEF.md section 4 step 3: takes raw NaC signals + transaction
features, runs both ML branches, combines into one score, thresholds into a
decision, attaches the explanation. This module does NOT call nac/client.py
itself — the agent (Days 6-7) decides which of the 5 signals to fetch and
passes whatever it collected in here, so this can be tested end-to-end with
fixture data and no network dependency, per the brief.

Because the agent only fetches the signals it decides are relevant, any of
the 4 network-derived features may be missing for a given transaction; see
build_feature_row() for the "not fetched" defaults.

Run with: python ml/risk_engine.py to see it evaluated against fixture
transactions (a clean approve, a clear block, and a step-up case).
"""

import math
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import joblib
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.explain import explain_autoencoder, explain_ensemble, load_autoencoder, load_ensemble_explainer

ENSEMBLE_MODEL_PATH = Path(__file__).resolve().parent / "models" / "ensemble.joblib"

# "Not fetched" defaults: the benign end of each feature's normal-transaction
# range (see generate_synthetic.py), so a signal the agent chose not to check
# doesn't get treated as suspicious just because it's absent.
DEFAULT_SIM_SWAP_RECENCY_HOURS = 2160.0
DEFAULT_DEVICE_SWAP_RECENCY_HOURS = 2160.0
DEFAULT_ROAMING = False
DEFAULT_REACHABLE = True

# Risk-score cutoffs. Not tuned against a target precision/recall — revisit
# once there's a demo scenario to validate against (see REFINEMENT_BACKLOG.md).
APPROVE_THRESHOLD = 0.3
BLOCK_THRESHOLD = 0.7

_ensemble_bundle = None
_ensemble_explainer = None
_ensemble_explainer_features = None
_autoencoder_bundle = None


def _get_ensemble_bundle() -> dict:
    global _ensemble_bundle
    if _ensemble_bundle is None:
        _ensemble_bundle = joblib.load(ENSEMBLE_MODEL_PATH)
    return _ensemble_bundle


def _get_ensemble_explainer():
    global _ensemble_explainer, _ensemble_explainer_features
    if _ensemble_explainer is None:
        _ensemble_explainer, _ensemble_explainer_features = load_ensemble_explainer()
    return _ensemble_explainer, _ensemble_explainer_features


def _get_autoencoder():
    global _autoencoder_bundle
    if _autoencoder_bundle is None:
        _autoencoder_bundle = load_autoencoder()
    return _autoencoder_bundle


def _hours_since(iso_timestamp: str) -> float:
    changed_at = datetime.fromisoformat(iso_timestamp)
    if changed_at.tzinfo is None:
        changed_at = changed_at.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - changed_at
    return max(delta.total_seconds() / 3600, 0.0)


def build_feature_row(transaction: dict, signals: dict) -> dict:
    """Assemble the model feature row from transaction info + whatever NaC
    signals were fetched.

    transaction: {"amount": float, "hour_of_day": int, "beneficiary_novelty": float}
    signals: any subset of:
        "sim_swap_date": {"latestSimChange": iso str}      (from get_sim_swap_date)
        "device_swap_date": {"latestDeviceChange": iso str} (from get_device_swap_date)
        "roaming": {"roaming": bool, ...}                   (from check_roaming_status)
        "reachability": {"reachable": bool, ...}             (from check_reachability)
    """
    row = {
        "amount": transaction["amount"],
        "hour_of_day": transaction["hour_of_day"],
        "beneficiary_novelty": transaction["beneficiary_novelty"],
        "sim_swap_recency_hours": DEFAULT_SIM_SWAP_RECENCY_HOURS,
        "roaming": int(DEFAULT_ROAMING),
        "device_swap_recency_hours": DEFAULT_DEVICE_SWAP_RECENCY_HOURS,
        "reachable": int(DEFAULT_REACHABLE),
    }

    if "sim_swap_date" in signals:
        row["sim_swap_recency_hours"] = _hours_since(signals["sim_swap_date"]["latestSimChange"])
    if "device_swap_date" in signals:
        row["device_swap_recency_hours"] = _hours_since(signals["device_swap_date"]["latestDeviceChange"])
    if "roaming" in signals:
        row["roaming"] = int(signals["roaming"]["roaming"])
    if "reachability" in signals:
        row["reachable"] = int(signals["reachability"]["reachable"])

    return row


def assess_transaction(transaction: dict, signals: dict) -> dict:
    """Run both branches on a transaction and return the combined decision."""
    row = build_feature_row(transaction, signals)
    return assess_feature_row(row)


def _anomaly_score(total_error: float, threshold: float) -> float:
    """Map a reconstruction error to a 0-1 anomaly score, centered so that
    an error at 3x the training threshold sits at the sigmoid's midpoint.

    A plain error/threshold ratio (the original approach) has a floor that's
    still comfortably above zero for ordinary in-distribution transactions
    (median ratio ~0.13 on legit test data), while the ensemble's predicted
    probability for a confident-legit transaction is much smaller (~0.01) —
    so a raw max(ensemble_proba, anomaly_score) essentially always picked
    the autoencoder, regardless of whether anything was actually anomalous.
    This sigmoid was chosen empirically (ml/evaluate_risk_engine.py) to give
    the lowest false-positive rate on legit transactions while keeping
    100% obvious-fraud and ~87% novel-fraud recall.
    """
    ratio = total_error / threshold if threshold > 0 else 0.0
    return 1.0 / (1.0 + math.exp(-1.5 * (ratio - 3.0)))


def score_feature_row(row: dict) -> dict:
    """The decision itself, without the SHAP explanation (which is the
    expensive part — a TreeExplainer call per row). Useful for scanning a
    large candidate pool quickly, e.g. demo/seed_dashboard.py picking rows
    that land in a specific decision band."""
    ensemble_bundle = _get_ensemble_bundle()
    X = pd.DataFrame([row])[ensemble_bundle["feature_columns"]]
    ensemble_proba = float(ensemble_bundle["model"].predict_proba(X)[0, 1])

    ae_model, ae_scaler, ae_threshold, ae_features = _get_autoencoder()
    ae_explanation = explain_autoencoder(row, ae_model, ae_scaler, ae_threshold, ae_features)
    anomaly_score = _anomaly_score(ae_explanation["total_error"], ae_threshold)

    risk_score = max(ensemble_proba, anomaly_score)

    if risk_score >= BLOCK_THRESHOLD:
        decision = "block"
    elif risk_score >= APPROVE_THRESHOLD:
        decision = "step-up"
    else:
        decision = "approve"

    # Which branch is "driving" only means something once a branch has
    # actually raised concern — for a clean approve, both agree it's fine,
    # and crediting whichever tiny number happened to be marginally bigger
    # is noise, not a real explanation.
    if decision == "approve":
        driving_branch = "none"
    else:
        driving_branch = "autoencoder" if anomaly_score > ensemble_proba else "ensemble"

    return {
        "decision": decision,
        "risk_score": risk_score,
        "ensemble_proba": ensemble_proba,
        "anomaly_score": anomaly_score,
        "driving_branch": driving_branch,
        "ae_explanation": ae_explanation,
    }


def assess_feature_row(row: dict) -> dict:
    """Same as assess_transaction, but for a row already in FEATURE_COLUMNS
    shape — used directly by demo/seed_dashboard.py, which samples rows from
    ml/data/synthetic_transactions.csv instead of going through live signals."""
    scored = score_feature_row(row)

    explainer, explainer_features = _get_ensemble_explainer()
    ensemble_explanation = explain_ensemble(row, explainer, explainer_features)

    return {
        "decision": scored["decision"],
        "risk_score": scored["risk_score"],
        "ensemble_proba": scored["ensemble_proba"],
        "anomaly_score": scored["anomaly_score"],
        "driving_branch": scored["driving_branch"],
        "features": row,
        "explanation": {
            "ensemble": ensemble_explanation,
            "autoencoder": scored["ae_explanation"],
        },
    }


def _hours_ago_iso(hours: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()


FIXTURES = [
    {
        "name": "clean approve (normal pilgrim transaction)",
        "transaction": {"amount": 120, "hour_of_day": 14, "beneficiary_novelty": 0.1},
        "signals": {
            "sim_swap_date": {"latestSimChange": _hours_ago_iso(2000)},
            "device_swap_date": {"latestDeviceChange": _hours_ago_iso(1800)},
            "roaming": {"roaming": False},
            "reachability": {"reachable": True},
        },
    },
    {
        "name": "clear block (recent SIM swap + new beneficiary + odd hour)",
        "transaction": {"amount": 2500, "hour_of_day": 2, "beneficiary_novelty": 0.95},
        "signals": {
            "sim_swap_date": {"latestSimChange": _hours_ago_iso(2)},
            "device_swap_date": {"latestDeviceChange": _hours_ago_iso(5)},
            "roaming": {"roaming": True},
            "reachability": {"reachable": False},
        },
    },
    {
        "name": "step-up (roaming but no SIM swap; device/reachability not checked)",
        "transaction": {"amount": 400, "hour_of_day": 15, "beneficiary_novelty": 0.3},
        "signals": {
            "sim_swap_date": {"latestSimChange": _hours_ago_iso(1500)},
            "roaming": {"roaming": True},
        },
    },
]


def main() -> None:
    for fixture in FIXTURES:
        result = assess_transaction(fixture["transaction"], fixture["signals"])
        print(f"\n=== {fixture['name']} ===")
        print(
            f"decision={result['decision']}  risk_score={result['risk_score']:.3f}  "
            f"(ensemble={result['ensemble_proba']:.3f}, anomaly={result['anomaly_score']:.3f}, "
            f"driving={result['driving_branch']})"
        )
        top_features = result["explanation"]["ensemble"]["ranked_features"][:3]
        print("top ensemble features:", [(f, round(v, 3)) for f, v in top_features])


if __name__ == "__main__":
    main()
