"""Evaluate the combined risk engine (ensemble + autoencoder, as actually
combined by risk_engine.assess_feature_row) on the held-out test split —
not each branch in isolation, which is what train_ensemble.py and
train_autoencoder.py each already report on their own.

Uses the exact same split (seed=42, test_size=0.2, stratify=y) as
train_ensemble.py / train_autoencoder.py, so results are on data the
models never trained on.

Run with: python ml/evaluate_risk_engine.py
"""

import sys
from collections import Counter
from pathlib import Path

import pandas as pd
from sklearn.model_selection import train_test_split

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.risk_engine import assess_feature_row
from ml.train_ensemble import DATA_PATH, FEATURE_COLUMNS


def main() -> None:
    df = pd.read_csv(DATA_PATH)
    df["roaming"] = df["roaming"].astype(int)
    df["reachable"] = df["reachable"].astype(int)

    X = df[FEATURE_COLUMNS]
    y = df["label"]

    _, X_test, _, y_test, _, fraud_type_test = train_test_split(
        X, y, df["fraud_type"], test_size=0.2, stratify=y, random_state=42
    )

    decisions = []
    driving_branches = []
    risk_scores = []

    for _, row in X_test.iterrows():
        result = assess_feature_row(row.to_dict())
        decisions.append(result["decision"])
        driving_branches.append(result["driving_branch"])
        risk_scores.append(result["risk_score"])

    X_test = X_test.copy()
    X_test["label"] = y_test.values
    X_test["fraud_type"] = fraud_type_test.values
    X_test["decision"] = decisions
    X_test["driving_branch"] = driving_branches
    X_test["risk_score"] = risk_scores

    print(f"n={len(X_test)}")
    print("\n--- Decision distribution ---")
    print(Counter(decisions))

    print("\n--- Driving branch distribution ---")
    print(Counter(driving_branches))

    print("\n--- Flagged (step-up or block) rate by fraud_type ---")
    for fraud_type in ["none", "obvious", "novel"]:
        subset = X_test[X_test["fraud_type"] == fraud_type]
        if len(subset) == 0:
            continue
        flagged = (subset["decision"] != "approve").sum()
        blocked = (subset["decision"] == "block").sum()
        print(
            f"{fraud_type:>8}: n={len(subset):4d}  flagged(step-up+block)={flagged:4d} "
            f"({flagged / len(subset):.1%})  blocked={blocked:4d} ({blocked / len(subset):.1%})"
        )

    print("\n--- False positive rate on legit (none) transactions ---")
    legit = X_test[X_test["fraud_type"] == "none"]
    fp_rate = (legit["decision"] != "approve").mean()
    print(f"legit transactions flagged as step-up/block: {fp_rate:.1%}")

    print("\n--- Risk score distribution on legit (none) transactions ---")
    print(legit["risk_score"].describe().to_string())


if __name__ == "__main__":
    main()
