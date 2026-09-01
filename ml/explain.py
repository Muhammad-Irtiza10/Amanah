"""Per-transaction explanations for both risk-engine branches.

- Ensemble: SHAP's TreeExplainer, wired onto the ensemble's XGBoost base
  learner. TreeExplainer only supports tree models, so it can't run on the
  full StackingClassifier (which also has an MLP and a logistic-regression
  meta-learner) — XGBoost is the tree-based component whose contribution to
  the stack's decision it explains.
- Autoencoder: per-feature reconstruction error (squared error per input
  dimension), which directly shows which features drove the anomaly score,
  since there's no SHAP-style attribution for reconstruction error.

Run with: python ml/explain.py to see both explainers on a couple of sample
rows from the synthetic dataset.
"""

import sys
from pathlib import Path

import joblib
import pandas as pd
import shap
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.train_autoencoder import Autoencoder

ENSEMBLE_MODEL_PATH = Path(__file__).resolve().parent / "models" / "ensemble.joblib"
AUTOENCODER_MODEL_PATH = Path(__file__).resolve().parent / "models" / "autoencoder.pt"


def load_ensemble_explainer() -> tuple[shap.TreeExplainer, list[str]]:
    bundle = joblib.load(ENSEMBLE_MODEL_PATH)
    xgb_model = bundle["model"].named_estimators_["xgb"]
    explainer = shap.TreeExplainer(xgb_model)
    return explainer, bundle["feature_columns"]


def explain_ensemble(row: dict, explainer: shap.TreeExplainer, feature_columns: list[str]) -> dict:
    """Per-feature SHAP contributions (log-odds) for the ensemble's XGBoost component."""
    X = pd.DataFrame([row])[feature_columns]
    shap_values = explainer.shap_values(X)[0]

    contributions = dict(zip(feature_columns, (float(v) for v in shap_values)))
    ranked = sorted(contributions.items(), key=lambda item: abs(item[1]), reverse=True)

    return {
        "base_value": float(explainer.expected_value),
        "contributions": contributions,
        "ranked_features": ranked,
    }


def load_autoencoder() -> tuple[Autoencoder, object, float, list[str]]:
    bundle = torch.load(AUTOENCODER_MODEL_PATH, weights_only=False)
    model = Autoencoder(input_dim=bundle["input_dim"])
    model.load_state_dict(bundle["state_dict"])
    model.eval()
    return model, bundle["scaler"], bundle["threshold"], bundle["feature_columns"]


def explain_autoencoder(
    row: dict, model: Autoencoder, scaler, threshold: float, feature_columns: list[str]
) -> dict:
    """Per-feature reconstruction error, showing which input dimensions drove the anomaly score."""
    X = pd.DataFrame([row])[feature_columns]
    X_scaled = scaler.transform(X)
    X_tensor = torch.tensor(X_scaled, dtype=torch.float32)

    with torch.no_grad():
        reconstructed = model(X_tensor)
    per_feature_error = ((reconstructed - X_tensor) ** 2).numpy()[0]
    total_error = float(per_feature_error.mean())

    contributions = dict(zip(feature_columns, (float(v) for v in per_feature_error)))
    ranked = sorted(contributions.items(), key=lambda item: item[1], reverse=True)

    return {
        "total_error": total_error,
        "threshold": threshold,
        "is_anomaly": total_error > threshold,
        "contributions": contributions,
        "ranked_features": ranked,
    }


def main() -> None:
    data_path = Path(__file__).resolve().parent / "data" / "synthetic_transactions.csv"
    df = pd.read_csv(data_path)
    df["roaming"] = df["roaming"].astype(int)
    df["reachable"] = df["reachable"].astype(int)

    ensemble_explainer, ensemble_features = load_ensemble_explainer()
    ae_model, ae_scaler, ae_threshold, ae_features = load_autoencoder()

    sample_normal = df[df["fraud_type"] == "none"].iloc[0]
    sample_fraud = df[df["fraud_type"] == "obvious"].iloc[0]

    for label, sample in [("normal", sample_normal), ("obvious fraud", sample_fraud)]:
        row = sample[ensemble_features].to_dict()

        print(f"\n=== {label} (transaction_id={sample['transaction_id']}) ===")

        ensemble_result = explain_ensemble(row, ensemble_explainer, ensemble_features)
        print("Ensemble (SHAP, XGBoost component):")
        for feature, value in ensemble_result["ranked_features"]:
            print(f"  {feature:>26}: {value:+.4f}")

        ae_result = explain_autoencoder(row, ae_model, ae_scaler, ae_threshold, ae_features)
        print(f"Autoencoder (reconstruction error, total={ae_result['total_error']:.6g}, "
              f"threshold={ae_result['threshold']:.6g}, anomaly={ae_result['is_anomaly']}):")
        for feature, value in ae_result["ranked_features"]:
            print(f"  {feature:>26}: {value:.6g}")


if __name__ == "__main__":
    main()
