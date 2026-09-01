"""Synthetic transaction generator for Amanah's fraud risk engine.

Produces transactions with the features named in PROJECT_BRIEF.md section 4
step 2: amount, time of day, beneficiary novelty, SIM-swap recency, roaming
status, device-swap recency, reachability. Fraud rows split into two kinds:

- "obvious" fraud: the classic correlated red-flag combo (recent SIM/device
  swap + brand-new beneficiary + odd hour + roaming) — the pattern the
  supervised stacking ensemble should learn cleanly.
- "novel" fraud: each feature independently has a chance of being pulled to
  an unusual value, instead of all red flags firing together. This decorrelates
  it from the obvious pattern, so a supervised model trained on that pattern
  tends to miss it — it's meant to be caught by the autoencoder's
  reconstruction error instead.

Run with: python ml/data/generate_synthetic.py [--n 20000] [--fraud-rate 0.07]
"""

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

FEATURE_COLUMNS = [
    "amount",
    "hour_of_day",
    "beneficiary_novelty",
    "sim_swap_recency_hours",
    "roaming",
    "device_swap_recency_hours",
    "reachable",
]


def _hour_weights(peak_hour: float, spread: float) -> np.ndarray:
    """A 24-hour probability distribution bumped around peak_hour (circular)."""
    hours = np.arange(24)
    diff = np.minimum(np.abs(hours - peak_hour), 24 - np.abs(hours - peak_hour))
    weights = np.exp(-0.5 * (diff / spread) ** 2) + 0.02
    return weights / weights.sum()


_HOUR_WEIGHTS_NORMAL = _hour_weights(peak_hour=14, spread=5)  # daytime-biased
_HOUR_WEIGHTS_ODD = _hour_weights(peak_hour=2.5, spread=2.5)  # "2:14 AM" story


def _generate_normal(n: int, rng: np.random.Generator) -> pd.DataFrame:
    return pd.DataFrame({
        "amount": np.clip(rng.lognormal(mean=np.log(150), sigma=0.9, size=n), 5, 5000),
        "hour_of_day": rng.choice(24, size=n, p=_HOUR_WEIGHTS_NORMAL),
        "beneficiary_novelty": rng.beta(1.5, 5, size=n),
        "sim_swap_recency_hours": np.clip(rng.exponential(scale=1500, size=n), 0, 2160),
        "roaming": rng.random(n) < 0.08,
        "device_swap_recency_hours": np.clip(rng.exponential(scale=1400, size=n), 0, 2160),
        "reachable": rng.random(n) < 0.95,
    })


def _generate_obvious_fraud(n: int, rng: np.random.Generator) -> pd.DataFrame:
    return pd.DataFrame({
        "amount": np.clip(rng.lognormal(mean=np.log(900), sigma=0.8, size=n), 20, 8000),
        "hour_of_day": rng.choice(24, size=n, p=_HOUR_WEIGHTS_ODD),
        "beneficiary_novelty": rng.beta(6, 1.5, size=n),
        "sim_swap_recency_hours": rng.uniform(0, 48, size=n),
        "roaming": rng.random(n) < 0.65,
        "device_swap_recency_hours": rng.uniform(0, 72, size=n),
        "reachable": rng.random(n) < 0.6,
    })


def _generate_novel_fraud(n: int, rng: np.random.Generator) -> pd.DataFrame:
    base = _generate_normal(n, rng)
    pull_mask = rng.random((n, len(FEATURE_COLUMNS))) < 0.55

    idx = pull_mask[:, 0]
    base.loc[idx, "amount"] = np.clip(rng.lognormal(mean=np.log(3000), sigma=0.6, size=idx.sum()), 500, 9000)

    idx = pull_mask[:, 1]
    base.loc[idx, "hour_of_day"] = rng.choice(24, size=idx.sum(), p=_HOUR_WEIGHTS_ODD)

    idx = pull_mask[:, 2]
    base.loc[idx, "beneficiary_novelty"] = rng.beta(5, 1.5, size=idx.sum())

    idx = pull_mask[:, 3]
    base.loc[idx, "sim_swap_recency_hours"] = rng.uniform(0, 96, size=idx.sum())

    idx = pull_mask[:, 4]
    base.loc[idx, "roaming"] = True

    idx = pull_mask[:, 5]
    base.loc[idx, "device_swap_recency_hours"] = rng.uniform(0, 120, size=idx.sum())

    idx = pull_mask[:, 6]
    base.loc[idx, "reachable"] = False

    return base


def generate_synthetic_transactions(
    n: int = 20000,
    fraud_rate: float = 0.07,
    obvious_fraud_share: float = 0.6,
    seed: int = 42,
) -> pd.DataFrame:
    """Generate a synthetic transaction dataset.

    Returns a DataFrame with FEATURE_COLUMNS, a binary `label` (1 = fraud),
    and a `fraud_type` column ("none" / "obvious" / "novel"). `fraud_type`
    directly encodes how the label was generated — drop it before training
    any model on this data; it's meant for evaluation and for picking demo
    scenarios (e.g. the autoencoder-focused scenario should sample from
    fraud_type == "novel").
    """
    rng = np.random.default_rng(seed)

    n_fraud = round(n * fraud_rate)
    n_obvious = round(n_fraud * obvious_fraud_share)
    n_novel = n_fraud - n_obvious
    n_normal = n - n_fraud

    normal_df = _generate_normal(n_normal, rng)
    normal_df["label"] = 0
    normal_df["fraud_type"] = "none"

    obvious_df = _generate_obvious_fraud(n_obvious, rng)
    obvious_df["label"] = 1
    obvious_df["fraud_type"] = "obvious"

    novel_df = _generate_novel_fraud(n_novel, rng)
    novel_df["label"] = 1
    novel_df["fraud_type"] = "novel"

    df = pd.concat([normal_df, obvious_df, novel_df], ignore_index=True)
    df = df.sample(frac=1, random_state=seed).reset_index(drop=True)
    df.insert(0, "transaction_id", [f"txn_{i:06d}" for i in range(len(df))])

    df["hour_of_day"] = df["hour_of_day"].astype(int)
    df["roaming"] = df["roaming"].astype(bool)
    df["reachable"] = df["reachable"].astype(bool)
    df["amount"] = df["amount"].round(2)
    df["beneficiary_novelty"] = df["beneficiary_novelty"].round(3)
    df["sim_swap_recency_hours"] = df["sim_swap_recency_hours"].round(1)
    df["device_swap_recency_hours"] = df["device_swap_recency_hours"].round(1)

    return df


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic Amanah transactions.")
    parser.add_argument("--n", type=int, default=20000)
    parser.add_argument("--fraud-rate", type=float, default=0.07)
    parser.add_argument("--obvious-share", type=float, default=0.6)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--output", type=str, default=str(Path(__file__).resolve().parent / "synthetic_transactions.csv"))
    args = parser.parse_args()

    df = generate_synthetic_transactions(
        n=args.n,
        fraud_rate=args.fraud_rate,
        obvious_fraud_share=args.obvious_share,
        seed=args.seed,
    )

    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)

    print(f"Generated {len(df)} transactions -> {output_path}")
    print(df["fraud_type"].value_counts().to_string())
    print(f"Fraud rate: {(df['label'] == 1).mean():.2%}")


if __name__ == "__main__":
    main()
