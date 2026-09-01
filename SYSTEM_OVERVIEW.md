# Amanah — System Overview

For the team. This explains what's built, how a transaction flows through
the system, what each dashboard tab shows, and what's actually running
behind it. For "how do I start it," see `README.md`. For the full original
plan, see `PROJECT_BRIEF.md`.

---

## 1. What we built, in one paragraph

Amanah sits between a bank transaction and its approval. An AI agent
decides which of 5 live telecom signals (from Nokia's network APIs) are
worth checking for that specific transaction, then two independent machine
learning models score it — one trained on known fraud patterns, one that
only knows what "normal" looks like and flags anything that deviates from
it. The two scores combine into one decision: **approve**, **step-up**
(ask for extra verification), or **block** — always with a plain-English
explanation of why. A separate rule-based layer watches for patterns
across multiple transactions (not just one at a time), to catch attackers
who deliberately keep each individual transfer looking small and boring.
Everything is logged and shown live on a dashboard.

---

## 2. How one transaction flows through the system

```
Transaction request (phone number, amount, time, is-new-recipient?)
        │
        ▼
1. AI AGENT DECIDES WHAT TO CHECK
   An LLM (Groq, Gemini as backup) looks at the transaction and picks
   which of the 5 Nokia signals are worth checking. A small transfer to
   a known contact might only need one check; a large transfer to a
   brand-new contact at 2am gets the full sweep.
        │
        ▼
2. FETCH THE CHOSEN SIGNALS FROM NOKIA
   Live calls to Nokia's Network-as-Code sandbox for whichever of the 5
   signals were picked. Falls back to cached data if Nokia is slow/down.
        │
        ▼
3. TWO ML MODELS SCORE IT INDEPENDENTLY
   - Ensemble (supervised): trained on known fraud patterns
   - Autoencoder (unsupervised): trained only on normal transactions,
     flags anything it can't reconstruct well as an outlier
   Both scores combine into one risk score.
        │
        ▼
4. VELOCITY / STRUCTURING CHECK
   Looks at this phone number's OWN recent transaction history (not the
   current transaction alone). If several transactions have stacked up
   in a short window AND there's a recent SIM/device swap, this escalates
   the decision — even if this specific transfer looked fine on its own.
   Can only ever make the decision more severe, never less.
        │
        ▼
5. DECISION: approve / step-up / block
   Logged to the database with the full explanation, shown live on the
   dashboard.
```

---

## 3. The dashboard — tab by tab

The dashboard is a Next.js web app. All 4 pages talk to one backend
(FastAPI) which does the actual work described above.

### 🏠 Home (`/`)

**What it shows:** The pitch — what the problem is, how the system works,
the 5 signals, what makes it explainable instead of a black box. Also a
small "live proof" strip at the top showing real counts (total
transactions, block rate, etc.) pulled from the actual database — not
hardcoded numbers.

**Backend behind it:** `dashboard/app/page.tsx` fetches recent
transactions from the backend (`GET /transactions`) and computes those
summary stats live. No AI/ML runs on this page — it's just displaying
data that's already been decided and stored.

### 📋 Live Decisions (`/decisions`)

**What it shows:** A real-time feed of every transaction the system has
processed — phone number, amount, time, risk score, and the decision
(color-coded: green=approve, amber=step-up, red=block). Click any row to
see the full detail.

**Backend behind it:** Polls `GET /transactions` every 5 seconds. Backend
route: `api/main.py`. Data source: the `transaction_decisions` table in
Supabase (Postgres), written every time a transaction is processed.

### 📊 Analytics (`/analytics`)

**What it shows:** Charts summarizing everything that's happened —
- Stat tiles: total transactions, block rate, step-up rate, average risk
- A 14-day trend chart (decisions per day, broken down by outcome)
- Decision breakdown (how many approve/step-up/block)
- **Driving branch** — of the transactions that got flagged, which part
  of the system caught it: the ensemble model, the autoencoder, or the
  velocity/structuring layer
- Signal-check frequency — how often each of the 5 signals actually gets
  checked

**Backend behind it:** Fetches up to 500 recent transactions
(`GET /transactions?limit=500`) and aggregates them in
`dashboard/lib/analytics.ts`. Same underlying database as the live feed —
this page just does math on top of it (no separate backend endpoint).

### 🔍 Transaction Detail (`/transactions/[id]`)

**What it shows:** Everything about one specific transaction — the
decision, risk score, which signals were checked, the agent's own
reasoning for why it checked what it checked, and the **reasoning
trace**: a terminal-style breakdown showing exactly which factors pushed
the risk score up or down (e.g. "New beneficiary account +36%", "SIM
swapped 0.2h ago +6%"), plus a note if the velocity/structuring layer
escalated the decision.

**Backend behind it:** `GET /transactions/{id}`. The explanation data
(SHAP values for the ensemble, reconstruction error for the autoencoder)
was computed once when the transaction was originally processed and
stored alongside the decision — this page just displays it.

### 📱 Try Demo (`/verify`)

**What it shows:** What an actual end-user would see — a simple "send
money" form. Type a phone number and amount, submit, watch it verify,
and see the real-time result (approved / needs extra verification /
blocked).

**Backend behind it:** This is the only tab that actually *triggers* the
full pipeline live — `POST /transactions`. Submitting the form runs the
entire flow in step 2 above (real AI agent decision, real Nokia calls,
real ML scoring, real velocity check) and writes a new row to the
database, which is why it also shows up immediately in Live Decisions.

---

## 4. The 5 Nokia signals

| Signal | What it checks |
|---|---|
| **SIM Swap** | Was the SIM card recently swapped? (classic fraud setup) |
| **Number Verification** | Does the phone number match the currently active SIM? |
| **Device Swap** | Was the physical device recently changed? |
| **Roaming Status** | Is the device currently roaming internationally? |
| **Reachability** | Is the device reachable right now? |

Not every transaction checks all 5 — the AI agent decides which are worth
the live network call based on how risky the transaction already looks.

## 5. The ML engine

Two models look at every transaction independently:

- **Ensemble** (XGBoost + Random Forest + MLP, combined): trained on
  labeled examples of past fraud. Good at recognizing patterns it's seen
  before.
- **Autoencoder** (neural network): trained only on normal transactions.
  Has no concept of "fraud" — it just knows what normal looks like, and
  flags anything it can't reconstruct well as unusual.

The two scores are combined (whichever is more concerned wins) — this is
what makes the system catch both known fraud *and* novel patterns neither
model was specifically trained to expect.

## 6. The velocity / structuring layer

Added after a team discussion about a specific attack: someone sending
many small, individually-normal-looking transfers instead of one large
suspicious one, to avoid tripping the per-transaction models. This layer
looks at each phone number's *recent history*, not just the current
transaction, and escalates the decision if a pattern shows up — it can't
stop the first transaction or two (nothing to see yet at that point), but
it caps the damage once the pattern emerges.

It checks **three time windows at once**, not just one — more than 3
transfers in an hour, more than 6 in a day, or more than 10 in a week —
so an attacker can't dodge it just by spacing transfers out further apart.
Tripping any of the three, combined with a recent SIM/device swap on that
number, escalates straight to block; the count alone (no swap signal)
only escalates to step-up, since fast-but-legitimate activity exists too.

---

## 7. Tech stack, at a glance

| Layer | Technology |
|---|---|
| AI agent / orchestration | LangGraph + Groq (primary LLM) + Gemini (fallback) |
| Telecom signals | Nokia Network-as-Code (CAMARA APIs) |
| ML models | scikit-learn, XGBoost, PyTorch |
| Explainability | SHAP (ensemble), reconstruction error (autoencoder) |
| Backend API | FastAPI (Python) |
| Database / audit log | Supabase (Postgres) |
| Dashboard | Next.js + TypeScript + Tailwind |

---

## 8. Current status

Fully built and working end-to-end, live-tested: all 5 Nokia signals, both
ML models, the agent, the velocity layer, and all 5 dashboard pages. Not
yet done: the curated 3-4 "pitch story" demo scenarios (clean approve,
clear block, step-up, novel-fraud) beyond the structuring one already
built, and final visual/design polish on the dashboard.