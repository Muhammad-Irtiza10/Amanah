-- Audit-log table for transaction decisions. Run once in the Supabase
-- SQL Editor (Project -> SQL Editor -> New query) before using the
-- /transactions webhook. api/db.py inserts into this table.

create table transaction_decisions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  phone_number text not null,
  amount numeric not null,
  hour_of_day int not null,
  beneficiary_novelty numeric not null,
  decision text not null,
  risk_score numeric not null,
  ensemble_proba numeric not null,
  anomaly_score numeric not null,
  driving_branch text not null,
  signals_checked jsonb not null,
  signal_reasoning text,
  features jsonb not null,
  explanation jsonb not null,
  velocity jsonb not null default '{}'::jsonb,
  signal_provenance jsonb not null default '{}'::jsonb
);

-- If the table already exists (created before the velocity/structuring
-- check or signal provenance was added), run just these instead of the create table above:
-- alter table transaction_decisions add column velocity jsonb not null default '{}'::jsonb;
-- alter table transaction_decisions add column if not exists signal_provenance jsonb not null default '{}'::jsonb;
