"""Unsupervised autoencoder for novel fraud, trained on normal transactions only.

Architecture per PROJECT_BRIEF.md section 4 step 2: input -> dense(32) ->
dense(8, bottleneck) -> dense(32) -> output, MSE loss. The per-transaction
reconstruction error becomes the anomaly signal: trained only on normal
(label == 0) transactions, so it learns what "normal" looks like and should
reconstruct fraud (which it never saw) poorly.

Uses the same train/test split as train_ensemble.py (same seed, size, and
stratification) so both branches are evaluated on the identical held-out set.

Run with: python ml/train_autoencoder.py
"""

from pathlib import Path

import numpy as np
import pandas as pd
import torch
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from torch import nn

DATA_PATH = Path(__file__).resolve().parent / "data" / "synthetic_transactions.csv"
MODEL_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODEL_DIR / "autoencoder.pt"

FEATURE_COLUMNS = [
    "amount",
    "hour_of_day",
    "beneficiary_novelty",
    "sim_swap_recency_hours",
    "roaming",
    "device_swap_recency_hours",
    "reachable",
]

THRESHOLD_PERCENTILE = 95


class Autoencoder(nn.Module):
    def __init__(self, input_dim: int):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 32),
            nn.ReLU(),
            nn.Linear(32, 8),
            nn.ReLU(),
        )
        self.decoder = nn.Sequential(
            nn.Linear(8, 32),
            nn.ReLU(),
            nn.Linear(32, input_dim),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.decoder(self.encoder(x))


def load_dataset(path: Path = DATA_PATH) -> pd.DataFrame:
    df = pd.read_csv(path)
    df["roaming"] = df["roaming"].astype(int)
    df["reachable"] = df["reachable"].astype(int)
    return df


def reconstruction_error(model: Autoencoder, X: torch.Tensor) -> np.ndarray:
    model.eval()
    with torch.no_grad():
        reconstructed = model(X)
        error = torch.mean((reconstructed - X) ** 2, dim=1)
    return error.numpy()


def main() -> None:
    df = load_dataset()

    X = df[FEATURE_COLUMNS]
    y = df["label"]

    X_train, X_test, y_train, y_test, fraud_type_train, fraud_type_test = train_test_split(
        X, y, df["fraud_type"], test_size=0.2, stratify=y, random_state=42
    )

    X_train_normal = X_train[y_train == 0]

    scaler = StandardScaler()
    X_train_normal_scaled = scaler.fit_transform(X_train_normal)
    X_test_scaled = scaler.transform(X_test)

    X_train_tensor = torch.tensor(X_train_normal_scaled, dtype=torch.float32)
    X_test_tensor = torch.tensor(X_test_scaled, dtype=torch.float32)

    model = Autoencoder(input_dim=len(FEATURE_COLUMNS))
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
    loss_fn = nn.MSELoss()

    print(f"Training autoencoder on {len(X_train_tensor)} normal transactions...")
    model.train()
    n_epochs = 100
    batch_size = 128
    for epoch in range(n_epochs):
        permutation = torch.randperm(X_train_tensor.size(0))
        epoch_loss = 0.0
        for i in range(0, X_train_tensor.size(0), batch_size):
            indices = permutation[i : i + batch_size]
            batch = X_train_tensor[indices]

            optimizer.zero_grad()
            reconstructed = model(batch)
            loss = loss_fn(reconstructed, batch)
            loss.backward()
            optimizer.step()
            epoch_loss += loss.item() * batch.size(0)

        if (epoch + 1) % 20 == 0:
            print(f"epoch {epoch + 1}/{n_epochs}: loss={epoch_loss / X_train_tensor.size(0):.4f}")

    train_errors = reconstruction_error(model, X_train_tensor)
    threshold = float(np.percentile(train_errors, THRESHOLD_PERCENTILE))
    print(f"\nReconstruction-error threshold ({THRESHOLD_PERCENTILE}th percentile of training errors): {threshold:.6g}")

    test_errors = reconstruction_error(model, X_test_tensor)
    y_pred = (test_errors > threshold).astype(int)

    print("\n--- Classification report (test set, anomaly flag vs label) ---")
    print(classification_report(y_test, y_pred, target_names=["legit", "fraud"]))
    print("Confusion matrix (rows=actual, cols=predicted):")
    print(confusion_matrix(y_test, y_pred))

    print("\n--- Recall by fraud_type (test set) ---")
    for fraud_type in ["obvious", "novel"]:
        mask = (fraud_type_test == fraud_type).to_numpy()
        if mask.sum() == 0:
            continue
        caught = y_pred[mask].sum()
        print(f"{fraud_type:>8}: caught {caught}/{mask.sum()} ({caught / mask.sum():.1%})")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    torch.save(
        {
            "state_dict": model.state_dict(),
            "scaler": scaler,
            "threshold": threshold,
            "feature_columns": FEATURE_COLUMNS,
            "input_dim": len(FEATURE_COLUMNS),
        },
        MODEL_PATH,
    )
    print(f"\nSaved model -> {MODEL_PATH}")


if __name__ == "__main__":
    main()
