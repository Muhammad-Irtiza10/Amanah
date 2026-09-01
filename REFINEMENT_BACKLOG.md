# Refinement backlog

Things noticed while building that are worth a second look. Resolved items
are kept (not deleted) so there's a record of what was found and how it was
fixed — useful if something regresses.

---

## Resolved

- **`driving_branch` was meaningless — autoencoder "won" 3945/4000 (98.6%)
  test rows, including ordinary approved transactions.** Root cause: a raw
  `max(ensemble_proba, anomaly_score)` comparison, where the autoencoder's
  score floor (median ratio ~0.13 on legit data) was consistently larger
  than the ensemble's floor (~0.01) for confident-legit cases, even though
  neither branch was actually flagging anything. Fixed two ways (see
  `ml/risk_engine.py::_anomaly_score`, validated with
  `ml/evaluate_risk_engine.py`):
  1. Recalibrated `anomaly_score` to a sigmoid centered at 3x the training
     threshold (empirically chosen), which lowered the legit false-positive
     rate from 8.4% to 0.9% while keeping 100% obvious-fraud and ~87%
     novel-fraud recall (a real improvement over either branch alone: 79.7%
     ensemble-only, 83.9% autoencoder-only, previously reported in
     `train_ensemble.py`/`train_autoencoder.py`).
  2. `driving_branch` is now `"none"` for approve decisions (attribution
     only means something once a branch actually raised concern) — added as
     a third value in `api/schemas.py`, `dashboard/lib/api.ts`, and the
     dashboard UI. Among actually-flagged decisions the split is now a
     genuine ~74%/26% autoencoder/ensemble, not 98.6%/1.4%.
  — found 2026-08-30/31, fixed 2026-08-31

- **The "roaming but no SIM swap" step-up case doesn't reach step-up under
  the corrected calibration either — confirmed it's not a bug.** The model
  correctly learned that isolated roaming isn't risky, since training data
  only ever bundled it with other signals. Step-up decisions are a
  genuinely narrow band (~4.75% of transactions). `demo/seed_dashboard.py`
  now scores a large candidate pool (`score_feature_row`, no SHAP — cheap)
  and selects toward a target decision mix instead of relying on a plain
  random sample, so the demo data reliably includes real step-up examples
  drawn from what the model actually produces.
  — found 2026-08-30, resolved 2026-08-31

- **Autoencoder's edge on "novel" fraud looked modest in isolation (83.9%
  vs ensemble's 79.7%).** Resolved by evaluating the *combined* system
  instead of each branch alone: 87.3% novel-fraud recall combined (with the
  corrected calibration) — a real, evidenced improvement from combining
  branches, not just a marginal one.
  — found 2026-08-30, validated 2026-08-31 via `ml/evaluate_risk_engine.py`

---

## Open

- **ReasoningTrace.tsx shows "×threshold" instead of the deck's "σ above
  baseline."** The slide 6 mock says "3.4σ above user baseline" (a
  standard-deviation figure), but `train_autoencoder.py` only computes a
  95th-percentile threshold, not a mean/std, so there's no real σ to
  report — used `total_error / threshold` instead, labeled honestly.
  Deliberately not fixing now: `train_autoencoder.py` has no fixed random
  seed, so retraining to add mean/std would produce a different model and
  invalidate the just-validated calibration in `_anomaly_score`. Revisit
  together (add the seed, add mean/std, recalibrate) rather than
  separately.
  — flagged 2026-08-31

- **Deck/PROJECT_BRIEF.md say "Groq (Llama 3.3 70B)" but that model is gone
  from Groq** (not in the account's model list as of 2026-08-30). Code
  already uses `openai/gpt-oss-120b` (confirmed working live) and
  `gemini-flash-latest`. The actual pitch deck (.pptx) isn't accessible to
  Claude Code — needs a manual text fix before submission.
  — flagged 2026-08-30

- **SIM Swap/Device Swap use raw REST; Roaming/Reachability use the SDK.**
  Functionally fine (both confirmed live), a mixed integration pattern in
  `nac/client.py` purely for code-maintenance clarity. Deprioritized —
  invisible to judges, no functional impact, not worth the time against
  higher-value work.
  — flagged 2026-08-29
