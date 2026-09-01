# Amanah — running it locally

Full project spec: `PROJECT_BRIEF.md`. This file is just "how do I start it."

Two servers, two terminal windows, both from the repo root
(`Amanah/`).

## 1. Backend (FastAPI)

```
.venv/Scripts/python.exe -m uvicorn api.main:app --port 8020 --reload
```

Leave this terminal open. It's ready when you see `Uvicorn running on
http://127.0.0.1:8020`. `--reload` is meant to pick up code changes
automatically, but in this dev environment it's proven unreliable — if a
change doesn't seem to be taking effect, don't trust it; stop the process
and start it fresh.

Port is 8020, not 8000 — this Windows dev session has repeatedly left
zombie processes squatting on ports (8000, then 8010) that neither
`Stop-Process` nor `taskkill` could reliably clear, even when Windows
itself reports the owning process no longer exists. If you hit a port
that won't free up, the fastest fix is just picking a new port rather than
debugging it — update `dashboard/.env.local`'s `NEXT_PUBLIC_API_URL` and
this command to match whatever port you land on. On a fresh machine/reboot
8000 is probably fine.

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