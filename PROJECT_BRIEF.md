# Amanah — Prototype Build Brief
**MENA Ignite Hackathon 2026 · Theme 4: Secure Fintech, Payments & Anti-Fraud Innovation**
**Prototype window: Aug 26 – Sep 9 (15 days)**

This document is the full spec for building Amanah. Paste this whole file to Claude Code
at the start of the project (or keep it as `PROJECT_BRIEF.md` in the repo root and reference
it each session) so it has full context without re-explaining the idea every time.

---

## 1. What we're building, in one paragraph

Amanah is an AI agent that sits between a bank transaction and approval. A LangGraph
orchestration agent decides which of five live telecom network signals (via Nokia
Network-as-Code / CAMARA APIs) are worth checking for this specific transaction. Those
signals feed a two-branch ML risk engine — a supervised stacking ensemble for known fraud
patterns, and an unsupervised autoencoder for novel fraud — which returns a decision
(approve / step-up / block) with a SHAP-based explanation. Everything is logged to an
audit trail and shown live on a fraud-ops dashboard. Built for pilgrims and remittance
senders in MENA, who are disproportionately targeted by SIM-swap fraud while roaming.

## 2. Mandatory hackathon rules (do not violate these)

- Must use ≥1 CAMARA API on Nokia Network-as-Code. We use five: SIM Swap, Number
  Verification, Device Swap, Device Roaming Status, Device Reachability Status.
- Must include an AI agent layer that *orchestrates* the APIs as decision inputs, not
  as buttons a user presses. The agent must be built **only** with tools from the
  hackathon's approved Resource & Tooling Guide (LangGraph, Groq, Gemini, FastAPI,
  Next.js, Supabase, etc. — all free/freemium tier, no external agent frameworks outside
  that list).
- All code must be original, written during the hackathon window.
- The ML risk engine (XGBoost, Random Forest, MLP, autoencoder, SHAP) is **not** the
  restricted "agent layer" — it's our own original code using standard open-source
  libraries (scikit-learn, XGBoost, PyTorch), which the rules explicitly permit.
  Keep this distinction clear in code comments and in the demo narration: agent
  layer = approved tools only; ML engine = our original models.

## 3. Repo structure

```
amanah/
├── PROJECT_BRIEF.md          # this file
├── agent/                    # LangGraph orchestration agent
│   ├── graph.py              # the LangGraph state graph
│   ├── nodes.py               # individual decision nodes
│   └── llm.py                 # Groq primary / Gemini Flash fallback wiring
├── nac/                      # Nokia Network-as-Code integration
│   ├── client.py              # wraps the network-as-code Python SDK
│   ├── simulators.py           # test number / scenario definitions
│   └── cache_fallback.py       # cached responses for demo-safe degradation
├── ml/
│   ├── data/
│   │   └── generate_synthetic.py   # synthetic transaction + fraud generator
│   ├── train_ensemble.py      # XGBoost + RF + MLP stacking ensemble
│   ├── train_autoencoder.py   # PyTorch autoencoder, trained on normal txns only
│   ├── risk_engine.py         # loads both models, combines scores -> decision
│   └── explain.py             # SHAP for ensemble; reconstruction-error breakdown for autoencoder
├── api/                       # FastAPI backend
│   ├── main.py                 # webhook endpoint, orchestrates agent -> ML -> decision
│   ├── schemas.py               # Pydantic request/response models
│   └── db.py                    # Supabase client, audit log writes
├── dashboard/                 # Next.js fraud-ops frontend
│   ├── app/
│   ├── components/
│   │   ├── DecisionFeed.tsx
│   │   ├── ReasoningTrace.tsx   # the SHAP explanation UI (matches deck slide 6)
│   │   ├── TransactionDetail.tsx
│   │   ├── EvidenceSourceBadge.tsx   # live NaC vs simulated fallback (see 5c)
│   │   └── verify/
│   │       └── JudgeDemoDock.tsx     # the 4 demo scenarios A-D (see 5d)
│   └── lib/api.ts
├── demo/
│   ├── scenarios.py            # scripted end-to-end demo transactions
│   └── seed_dashboard.py       # pre-populate dashboard for live demo
└── tests/
```

## 4. Build order (15 days, matches the deck's Phase 2 slide)

### Days 1–5 — Core engine

**STATUS: NaC integration (all 5 CAMARA signals) is DONE — see section 5a for exact
confirmed function signatures, request/response shapes, and test numbers. Do not
redo this discovery work.** Days 1–5 are complete: `cache_fallback.py` now has
cached entries for all five signals (see 5a), and the FastAPI `/health` route
exists.

1. ~~Environment & scaffolding, NaC registration~~ — DONE.
2. **Days 2–3: Synthetic data + ML models.** [NEXT UP]
   - Write `generate_synthetic.py`: produce transactions with features (amount, time of
     day, beneficiary novelty, SIM-swap recency, roaming status, device-swap recency,
     reachability) and injected fraud labels for ~5–10% of rows, covering both "obvious"
     fraud (for the ensemble) and "weird but not obviously labeled" fraud (for the
     autoencoder to catch via anomaly).
   - Train the stacking ensemble (`train_ensemble.py`): XGBoost + Random Forest + MLP
     base learners, logistic regression meta-learner. Evaluate with precision/recall,
     not just accuracy (fraud is imbalanced).
   - Train the autoencoder (`train_autoencoder.py`) on normal transactions only:
     input → dense(32) → dense(8, bottleneck) → dense(32) → output, MSE loss. Save the
     per-transaction reconstruction-error threshold from the training distribution.
   - **Fallback plan**: if time is short, drop in `IsolationForest` from scikit-learn as
     a same-day baseline for the unsupervised branch, then swap in the autoencoder once
     it's trained — don't block the pipeline on the harder model.
3. **Days 4–5: SHAP + risk engine assembly.**
   - Wire SHAP's `TreeExplainer` onto the ensemble to produce per-feature attributions.
   - Write the autoencoder's explanation as per-feature reconstruction error (which
     input dimensions contributed most to the error).
   - `risk_engine.py`: takes raw signals + transaction features → runs both branches →
     combines into one risk score → thresholds into approve/step-up/block → attaches
     the explanation. Test this end-to-end with fixture data before touching the agent.
   - Wire the Nokia NaC client (`nac/client.py`) against the sandbox, with
     `cache_fallback.py` storing known-good responses per simulator number so a live
     demo never breaks on a rate limit or network hiccup.

### Days 6–9 — Agent + UI
4. **Days 6–7: LangGraph agent.**
   - Build the state graph: input transaction → agent node decides which of the 5
     signals are relevant given context (e.g., small transfer to a known beneficiary
     might only need Number Verification; large + new beneficiary + odd hour triggers
     the full sweep) → calls `nac/client.py` for the chosen signals → passes everything
     to `risk_engine.py` → returns the decision + explanation.
   - Groq (Llama 3.3 70B) as primary LLM for the agent's reasoning step, Gemini Flash
     as fallback if Groq errors or rate-limits.
   - Expose this as the FastAPI webhook endpoint (`api/main.py`): accepts a transaction
     payload, runs the full pipeline, writes to Supabase, returns the decision.
5. **Days 8–9: Dashboard.**
   - Next.js app with a live feed of decisions (`DecisionFeed.tsx`), a detail view per
     transaction (`TransactionDetail.tsx`), and the reasoning-trace panel
     (`ReasoningTrace.tsx`) styled like the terminal mock on deck slide 6 — this is a
     judge-facing centerpiece, worth the polish.
   - Simple mobile-style screen (can be a single responsive page) showing what the
     end-user would see: "verifying your transaction..." → approved / extra verification
     needed / blocked.

### Days 10–12 — Demo hardening

**STATUS: the four scenarios below are DONE — built as the interactive Judge Demo
Dock on the `/verify` page rather than as a terminal script. See section 5d for the
presets, their expected verdicts, and how the offline-safety requirement is met.**

6. Build 3–4 scripted demo scenarios in `demo/scenarios.py`:
   - A clean approve (normal pilgrim transaction).
   - A clear block (recent SIM swap + new beneficiary + odd hour — mirrors the "2:14 AM"
     story from the pitch deck and video).
   - A step-up case (medium risk — e.g., roaming but no SIM swap).
   - A novel-fraud case designed to be caught mainly by the autoencoder, not the
     ensemble, so you can demo that branch specifically.
   - Confirm every scenario works against **cached fallback data**, not just live sandbox
     calls — sandbox flakiness during judging is the single biggest live-demo risk.
   - Record the demo video (screen capture of the dashboard running the scenarios) as
     backup in case live network access fails during judging.

### Days 13–15 — Buffer + submit
7. Polish UI details, re-test the full happy path and the failure/fallback path,
   confirm the pitch deck and demo video are aligned with what's actually built (update
   any slide numbers/claims that changed during the build), submit before Sep 9.

## 5. Key design decisions already made (don't relitigate mid-build)

- **ML models**: XGBoost + Random Forest + MLP stacking ensemble (supervised) +
  autoencoder (unsupervised), not a single model, not an LLM-only approach.
- **Explainability**: SHAP for the ensemble, reconstruction-error breakdown for the
  autoencoder. This is a differentiator vs. other teams — keep it visible in the UI.
- **Agent framework**: LangGraph specifically (it's in the approved tooling list and
  fits the "decide which APIs to call" requirement well).
- **5 CAMARA signals**: SIM Swap, Number Verification, Device Swap, Device Roaming
  Status, Device Reachability Status — more than most teams will use.
- **Graceful degradation is a feature, not a fallback excuse** — cached simulator
  responses are part of the pitch, mention them in the demo narration.

## 5a. STATUS: NaC integration layer — COMPLETE (all 5 signals confirmed live)

All five CAMARA signals have been tested against the real Nokia NaC sandbox and are
wired into `nac/client.py`. Do not re-discover these — they are proven correct.

**SIM Swap** (raw REST, same host as apihub.nokia.io passthrough)
- `check_sim_swap(phone_number, max_age=240)` → body `{"phoneNumber": str, "maxAge": int}`
  → response `{"swapped": bool}`
- `get_sim_swap_date(phone_number)` → body `{"phoneNumber": str}` → response
  `{"latestSimChange": ISO timestamp}`
- Test numbers: `+99999991000` → swapped=true; `+99999991001` → swapped=false

**Number Verification** (SDK + CAMARA 3-legged OAuth "fast flow" — NOT a simple key call)
- Requires: `get_client_credentials()`, `get_fast_flow_auth_endpoint()`,
  `build_authorization_url(...)`, a `/redirect` callback route, then `verify_number(code,
  state, phone_number)` → returns `device_phone_number_verified: bool`.
- This flow needs a real browser to open the auth URL and complete a redirect — it is
  NOT something that can run unattended or live during judging reliably.
  `verify_number_cached(phone_number)` exists in `cache_fallback.py` for demo use —
  **use the cached version in the actual demo, not the live OAuth flow.**
- Test numbers: `+99999991000` → verified=true; `+99999991001` → verified=false

**Device Swap** (raw REST, same pattern as SIM Swap)
- `check_device_swap(phone_number, max_age=120)` → body `{"phoneNumber": str, "maxAge":
  int}` → response `{"swapped": bool}`
- `get_device_swap_date(phone_number)` → body `{"phoneNumber": str}` → response
  `{"latestDeviceChange": ISO timestamp}`
- Test numbers: `+99999991000` → swapped=true; `+99999991001` → swapped=false

**Device Roaming Status** (via SDK, not raw REST — different endpoint pattern than
SIM/Device Swap; nested request body)
- `check_roaming_status(phone_number)` → body `{"device": {"phoneNumber": str}}` →
  response `{phoneNumber, lastStatusTime, roaming: bool, countryCode?: int,
  countryName?: [str]}` (country fields only present when roaming=true)
- Test numbers: `+99999991000` → roaming=true, countryCode=36, countryName=["HU"];
  `+99999991001` → roaming=false

**Device Reachability Status** (via SDK, nested request body, richer than a bare bool)
- `check_reachability(phone_number)` → body `{"device": {"phoneNumber": str}}` →
  response `{phoneNumber, reachable: bool, lastStatusTime, connectivity?: [str]}`
  (connectivity only present when reachable=true; values seen: `["SMS"]`, `["DATA"]`,
  `["SMS","DATA"]`)
- Test numbers: `+99999991000` → reachable=true, connectivity=["SMS"];
  `+99999991001` → reachable=true, connectivity=["DATA"];
  `+99999991002` → reachable=true, connectivity=["SMS","DATA"];
  `+99999991003` → reachable=false

**NaC fallback layer: COMPLETE** (updated 2026-09-11). `cache_fallback.py` now has
cached entries for all five signals — Number Verification, SIM Swap
(`check_sim_swap_cached` / `get_sim_swap_date_cached`), Device Swap
(`check_device_swap_cached` / `get_device_swap_date_cached`), Roaming
(`check_roaming_status_cached`) and Reachability (`check_reachability_cached`) —
each returning the exact shape its live `nac/client.py` counterpart returns, built
from the confirmed test-number responses above. Timestamps are computed relative to
"now", so cached responses still look fresh whenever the demo runs. A live demo
therefore never depends on the sandbox being reachable or fast enough.

## 5b. STATUS: Velocity / structuring detection — IMPLEMENTED

Not in the original plan — added after a team discussion about a specific attack the
per-transaction ML models can't see: **structuring** (a.k.a. smurfing). An attacker who
has taken over an account can avoid the fraud models entirely by sending many small,
individually-unremarkable transfers (normal amount, normal hour, no fresh red flags on
that specific transfer) instead of one large suspicious one — and can specifically wait
past the model's "very recent swap" window before starting, since the training data's
obvious-fraud pattern only used SIM swaps 0-48h old.

**Honest framing for the pitch**: this cannot stop the first transaction, or even the
first two, in a structuring attack — there's genuinely nothing to see yet at that point.
What it does is cap the damage by catching the *pattern* quickly once it emerges, the
same way real bank fraud/AML systems handle this (a per-transaction model plus a
velocity layer on top, not one model that does everything).

**How it works**: a new LangGraph node, `check_velocity` (`agent/nodes.py`), runs after
`run_risk_engine`, last in the graph before returning. It queries this phone number's own
transaction history from Supabase (`api/db.py::get_recent_activity`) against **three time
windows, not one** (`VELOCITY_RULES`) — a single fixed window can be paced around by an
attacker spacing transfers a few hours apart instead of minutes apart, so all three are
checked and escalation fires if *any* is crossed:
- more than 3 transactions in the last **hour** (a fast burst)
- more than 6 transactions in the last **day** (spread across the day)
- more than 10 transactions in the last **week** (a slow drip)

Thresholds grow sub-linearly with window size — sustained activity becomes more
plausible the longer the window (a few transfers to different family members over a week
is normal; the same count within an hour isn't). Very slow drips (many days apart) are
partly self-limiting anyway — the account owner would likely notice their own statement —
but the week-long window still catches the damage done before anyone looks.

Whichever window trips (checked shortest-first, so the most urgent one wins) — escalates,
never downgrades, the ML decision:
- Elevated count **+ a SIM/device swap within the last week** on this number
  (deliberately lenient — "even a low-confidence one" — since a patient attacker waits
  past the ML's tight recency window) → escalate straight to **block**, even if this
  specific transaction's own risk score was low.
- Elevated count **alone**, no swap signal → escalate to **step-up** only, not block
  (fast-but-legitimate activity exists — a shopkeeper settling several bills back to
  back shouldn't get hard-blocked).
- One extra safeguard: if the agent judged this transaction too unremarkable to bother
  checking SIM/device swap (exactly the blind spot a patient attacker would exploit),
  `check_velocity` checks live anyway once any window is elevated, rather than trusting
  a "not checked" default.

Surfaced on the dashboard: `driving_branch` can now be `"velocity"` (a 4th value,
alongside `ensemble`/`autoencoder`/`none`), and the reasoning trace shows a line like
`Velocity: 7 transactions in 1 day + SIM swap 18h ago — escalated to block` when it
fires. Supabase schema needs one added column — see `api/schema.sql`.

Testing tool: the `/verify` dashboard page has a "Clear history for this number" button
(and `DELETE /transactions/by-phone`), so a test number's activity can be reset before a
repeat demo run instead of leftover transactions from an earlier test skewing the count.

Demo: `demo/scenarios.py` has a dedicated structuring scenario — several small transfers
from the same test number in sequence; the first 1-2 are approved individually (correct
— nothing to see yet), a later one gets caught once the pattern plus a network signal
cross the threshold together. The same scenario is also available as Scenario C in the
Judge Demo Dock (see 5d), which is the preferred way to run it in front of judges.

## 5c. STATUS: Evidence provenance (`signal_provenance`) — IMPLEMENTED

Added 2026-09-11 (merged from `abin/amanah-stabilization-ui`). `signals_checked` only
records which signals the agent *requested* — it says nothing about where the answer
actually came from. `signal_provenance` closes that gap: a per-signal map recording
`"live_nac"` (a real Nokia NaC response), `"simulated_fallback"` (the cached response
from `cache_fallback.py`), or `"unavailable"` (neither produced usable data).

- `agent/nodes.py::_fetch_with_fallback` now returns `(data, source)` and validates the
  payload before trusting it — a response must be a non-empty dict, carry no `error`
  key, and contain at least one recognised CAMARA field
  (`latestSimChange` / `swapped` / `latestDeviceChange` / `roaming` / `reachable`).
  Malformed-but-error-free responses no longer pass as live.
- Written to Supabase as a `jsonb` column (`api/schema.sql`); `api/db.py` retries the
  insert without the field if the remote table hasn't been migrated yet, so writes
  degrade instead of failing.
- Surfaced per-signal on the transaction detail page via `EvidenceSourceBadge.tsx`.
- Covered by `tests/test_p2a_provenance.py` (13 tests).

Why it matters for judging: the pitch claims five *live* telecom signals. This makes
that claim auditable per transaction, and keeps it honest when the sandbox degrades
mid-demo rather than silently presenting simulated data as live.

## 5d. STATUS: Judge Demo Dock — the actual demo mechanism

The four canonical demo scenarios from section 4 step 6 are implemented as an
interactive dock on the `/verify` page, not as a terminal script. Defined in
`SCENARIO_PRESETS` in `dashboard/components/verify/JudgeDemoDock.tsx`:

| Code | Scenario | Inputs | Expected verdict |
|---|---|---|---|
| A | Clean Remittance | `+99999991001`, $75, 14:00, novelty 0.05 | APPROVE |
| B | Account Takeover | `+99999991000`, $2,800, 02:00, novelty 0.95 | BLOCK |
| C | Structuring Pattern | `+99999991000`, 5 sequential transfers ($45→$65) | BLOCK |
| D | Novel Anomaly | `+99999991003`, $1,500, 15:00, novelty 0.35 | STEP-UP |

Coverage against step 6's list: A is the clean approve; B is the clear block and
mirrors the deck's "2:14 AM" story (`+99999991000` always reports `swapped=true`);
D covers both the step-up case and the autoencoder-dominant novel-fraud case
(ensemble 0.031 vs autoencoder 0.697, so the unsupervised branch is visibly doing
the work); C covers the structuring attack from 5b.

B and C call `DELETE /transactions/by-phone` first to isolate the test number, so a
repeat run isn't skewed by leftover history.

**These run against the live pipeline, not precomputed fixtures** — every click is a
real `POST /transactions` through agent → NaC → ML → Supabase. Step 6's requirement
that scenarios survive without live services is met by graceful degradation at each
layer rather than by a separate offline script: the LLM falls back Groq → Gemini →
`deterministic_signal_selector`, NaC falls back to `cache_fallback`, Supabase falls
back to in-memory session history, and the ML models are local files. Those paths are
covered by `tests/test_p0_safety.py`.

`demo/scenarios.py` remains as a terminal-runnable version but currently only
implements the structuring scenario; the dock supersedes it for live presentation.

## 6. How to work with Claude Code from here

The API discovery phase (section 5a) needed a human clicking through a browser
Playground, which is why it went prompt-by-prompt. That phase is over. From here,
**work directly with Claude Code continuously** — you don't need to relay individual
prompts through anyone else. Tell it what to build next per the day-by-day order
below, let it write code, run it, iterate on errors, and move to the next item
yourself. Good moments to pause and think carefully (not necessarily to ask anyone
else, just to actually read and decide): after any ML model finishes training (check
the precision/recall numbers make sense), before the demo scenarios are finalized
(make sure they tell the story you want), and any time Claude Code says it's making
an assumption or asks you a design question it can't resolve alone.

What to ask Claude Code for, in order:
When starting a session, tell Claude Code which numbered step above you're on. Useful
prompts per phase:

- "Set up the repo structure from PROJECT_BRIEF.md section 3, with placeholder files."
- "Write generate_synthetic.py to produce N transactions with these features: [...],
  with realistic fraud correlation patterns for SIM-swap-adjacent fraud."
- "Write train_ensemble.py: XGBoost + RandomForest + MLP stacking ensemble on
  [dataset], evaluate with precision/recall/F1, save the trained model."
- "Write train_autoencoder.py in PyTorch: dense autoencoder, bottleneck size 8,
  trained only on rows where label == 0, output the per-sample reconstruction error."
- "Wire nac/client.py against the network_as_code Python SDK for SIM Swap and Number
  Verification, using sandbox simulator numbers, with a cached-fallback wrapper."
- "Build the LangGraph agent in agent/graph.py per PROJECT_BRIEF.md section 4 step 4."
- "Build the FastAPI webhook in api/main.py that ties the agent, risk engine, and
  Supabase logging together."
- "Build the Next.js dashboard components per PROJECT_BRIEF.md section 3, styled to
  match [reference the deck's slide 6 terminal mock / attach a screenshot]."
- "Write the 4 demo scenarios in demo/scenarios.py per PROJECT_BRIEF.md section 4 step 6."

Always paste error messages and actual data shapes when asking for debugging help —
don't just say "it doesn't work."

## 7. Reference materials

- Pitch deck: `Amanah_Pitch_Deck.pptx` (architecture diagram on slide 5, ML brain on
  slide 6, comparison on slide 7)
- Architecture diagram: `Amanah_Architecture_Diagram.png`
- Idea submission doc: `Amanah_Idea_Submission.docx`
