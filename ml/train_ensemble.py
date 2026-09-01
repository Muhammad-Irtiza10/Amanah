"""Supervised stacking ensemble for known fraud patterns.

XGBoost + Random Forest + MLP base learners, logistic regression meta-learner
(sklearn's StackingClassifier, which handles the out-of-fold stacking so the
meta-learner never sees a base learner's predictions on rows it was trained
on). Trained on ml/data/synthetic_transactions.csv, produced by
generate_synthetic.py.

`fraud_type` ("none"/"obvious"/"novel") is dropped before training since it
leaks the label, but kept around on the test split purely so we can report
recall separately for obvious vs. novel fraud — the ensemble is expected to
catch "obvious" fraud well and largely miss "novel" fraud, which is the
autoencoder's job (train_autoencoder.py).

Run with: python ml/train_ensemble.py
"""

from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    classification_report,
    confusion_matrix,
)
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

DATA_PATH = Path(__file__).resolve().parent / "data" / "synthetic_transactions.csv"
MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "ensemble.joblib"

FEATURE_COLUMNS = [
    "amount",
    "hour_of_day",
    "beneficiary_novelty",
    "sim_swap_recency_hours",
    "roaming",
    "device_swap_recency_hours",
    "reachable",
]


def load_dataset(path: Path = DATA_PATH) -> pd.DataFrame:
    df = pd.read_csv(path)
    df["roaming"] = df["roaming"].astype(int)
    df["reachable"] = df["reachable"].astype(int)
    return df


def build_ensemble(scale_pos_weight: float) -> StackingClassifier:
    xgb = XGBClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.1,
        scale_pos_weight=scale_pos_weight,
        eval_metric="logloss",
        random_state=42,
    )
    rf = RandomForestClassifier(
        n_estimators=300,
        max_depth=8,
        class_weight="balanced",
        random_state=42,
    )
    mlp = make_pipeline(
        StandardScaler(),
        MLPClassifier(hidden_layer_sizes=(32, 16), max_iter=500, random_state=42),
    )

    return StackingClassifier(
        estimators=[("xgb", xgb), ("rf", rf), ("mlp", mlp)],
        final_estimator=LogisticRegression(max_iter=1000),
        stack_method="predict_proba",
        cv=5,
    )


def evaluate(model: StackingClassifier, X_test: pd.DataFrame, y_test: pd.Series, fraud_type_test: pd.Series) -> None:
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    print("\n--- Classification report ---")
    print(classification_report(y_test, y_pred, target_names=["legit", "fraud"]))
    print(f"PR-AUC (average precision): {average_precision_score(y_test, y_proba):.3f}")
    print("\nConfusion matrix (rows=actual, cols=predicted):")
    print(confusion_matrix(y_test, y_pred))

    print("\n--- Recall by fraud_type (test set) ---")
    for fraud_type in ["obvious", "novel"]:
        mask = fraud_type_test == fraud_type
        if mask.sum() == 0:
            continue
        recall = y_pred[mask].mean()
        print(f"{fraud_type:>8}: caught {y_pred[mask].sum()}/{mask.sum()} ({recall:.1%})")


def main() -> None:
    df = load_dataset()

    X = df[FEATURE_COLUMNS]
    y = df["label"]

    X_train, X_test, y_train, y_test, fraud_type_train, fraud_type_test = train_test_split(
        X, y, df["fraud_type"], test_size=0.2, stratify=y, random_state=42
    )

    scale_pos_weight = (y_train == 0).sum() / (y_train == 1).sum()
    model = build_ensemble(scale_pos_weight=scale_pos_weight)

    print(f"Training on {len(X_train)} rows ({y_train.mean():.1%} fraud)...")
    model.fit(X_train, y_train)

    evaluate(model, X_test, y_test, fraud_type_test)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump({"model": model, "feature_columns": FEATURE_COLUMNS}, MODEL_PATH)
    print(f"\nSaved model -> {MODEL_PATH}")


if __name__ == "__main__":
    main()
