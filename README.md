# Amanah — running it locally

Full project spec: `PROJECT_BRIEF.md`. This file is just "how do I start it."

### Recommended Development Runtime
- **Python:** 3.12 (e.g. via `uv venv .venv --python 3.12`)
- **macOS Apple Silicon:** Requires Homebrew `libomp` for XGBoost:
  ```bash
  brew install libomp
  ```
  Amanah automatically constrains OpenMP to one thread on Apple Silicon for compatibility with the serialized XGBoost/scikit-learn ensemble.

Two servers, two terminal windows, both from the repo root
(`Amanah/`).

## 1. Backend (FastAPI)

```bash
uvicorn api.main:app --port 8000 --reload
```
(or `python -m uvicorn api.main:app --port 8000 --reload`)

Leave this terminal open. It's ready when you see `Uvicorn running on
http://127.0.0.1:8000`.

Port 8000 is the project standard across the FastAPI backend, the Next.js
dashboard API client (`dashboard/lib/api.ts`), and the CAMARA Number Verification
redirect callback. If port 8000 is already occupied on your machine, you can run
on an alternative port (e.g. `--port 8020`) and set
`NEXT_PUBLIC_API_URL=http://localhost:8020` in `dashboard/.env.local`.

Needs a real `.env` file at the repo root with `NOKIA_NAC_API_KEY`,
`GROQ_API_KEY`, `GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_KEY` filled in
(not the `your_key_here` placeholders).

## 2. Dashboard (Next.js)

In a second terminal:

```
cd dashboard
npm run dev
```

Ready when you see `Local: http://localhost:3000`.

## 3. Open it

**http://localhost:3000** in your browser. That's the dashboard — pages:
`/` (landing/pitch), `/decisions` (live feed), `/analytics` (charts),
`/verify` (mobile end-user demo).

## If the dashboard looks empty or shows errors

The backend needs to be running *first* — the dashboard just displays
whatever the backend gives it. If `/decisions` or `/analytics` looks empty,
check the backend terminal is still up, then refresh.

To add more demo data to look at:

```
.venv/Scripts/python.exe demo/seed_dashboard.py --n 70
```