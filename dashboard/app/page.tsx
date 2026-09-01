import Link from "next/link";
import { StatTile } from "@/components/charts/StatTile";
import { summaryStats } from "@/lib/analytics";
import { fetchTransactions } from "@/lib/api";

const SIGNALS = [
  { name: "SIM Swap", desc: "Was the SIM recently swapped?" },
  { name: "Number Verification", desc: "Does the number match the active SIM?" },
  { name: "Device Swap", desc: "Was the physical device recently swapped?" },
  { name: "Roaming Status", desc: "Is the device roaming internationally?" },
  { name: "Reachability", desc: "Is the device reachable right now?" },
];

const PIPELINE = [
  { title: "Transaction", desc: "A transfer request comes in" },
  { title: "LangGraph agent", desc: "Groq/Gemini decide which signals matter" },
  { title: "5 Nokia CAMARA APIs", desc: "Live telecom-network signals" },
  { title: "Two-branch ML engine", desc: "Stacking ensemble + autoencoder" },
  { title: "Decision", desc: "Approve / step-up / block, explained" },
];

export default async function LandingPage() {
  const transactions = await fetchTransactions(500).catch(() => []);
  const stats = summaryStats(transactions);

  return (
    <main>
      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pt-16 pb-12 text-center">
        <p className="mb-3 text-sm tracking-widest text-emerald-400 uppercase">
          MENA Ignite 2026 — Secure Fintech & Anti-Fraud
        </p>
        <h1 className="mb-4 text-4xl font-bold text-neutral-100 sm:text-5xl">Amanah</h1>
        <p className="mx-auto mb-8 max-w-2xl text-lg text-neutral-400">
          An AI agent that sits between a bank transaction and approval — reading live
          telecom-network signals, not just transaction history, to catch SIM-swap fraud
          before pilgrims and remittance senders lose their money.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/decisions"
            className="rounded bg-emerald-600 px-5 py-2.5 font-medium text-white hover:bg-emerald-500"
          >
            See live decisions
          </Link>
          <Link
            href="/verify"
            className="rounded border border-neutral-700 px-5 py-2.5 font-medium text-neutral-200 hover:bg-neutral-900"
          >
            Try the demo
          </Link>
        </div>
      </section>

      {/* Live proof strip */}
      {stats.total > 0 && (
        <section className="mx-auto max-w-4xl px-4 pb-16">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatTile label="Decisions logged" value={String(stats.total)} />
            <StatTile label="Block rate" value={`${(stats.blockRate * 100).toFixed(0)}%`} />
            <StatTile label="Step-up rate" value={`${(stats.stepUpRate * 100).toFixed(0)}%`} />
            <StatTile label="Avg risk score" value={stats.avgRiskScore.toFixed(2)} />
          </div>
        </section>
      )}

      {/* The problem */}
      <section className="border-t border-neutral-900 bg-neutral-950/60">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <h2 className="mb-3 text-xl font-semibold text-neutral-100">The problem</h2>
          <p className="max-w-2xl text-neutral-400">
            Pilgrims and remittance senders in MENA are disproportionately targeted by
            SIM-swap fraud while roaming — an attacker swaps the victim&apos;s SIM, then
            drains their account before anyone notices. Traditional fraud systems only see
            transaction history: amount, time, beneficiary. They never see what&apos;s
            happening on the phone network itself, which is exactly where this fraud starts.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-4xl px-4 py-14">
        <h2 className="mb-8 text-xl font-semibold text-neutral-100">How it works</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch sm:gap-2">
          {PIPELINE.map((step, i) => (
            <div key={step.title} className="flex flex-1 items-center gap-2">
              <div className="flex-1 rounded-lg border border-neutral-800 bg-neutral-900 p-4">
                <p className="mb-1 text-sm font-medium text-neutral-100">{step.title}</p>
                <p className="text-xs text-neutral-500">{step.desc}</p>
              </div>
              {i < PIPELINE.length - 1 && (
                <span className="hidden text-neutral-700 sm:block">→</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* The 5 signals */}
      <section className="border-t border-neutral-900 bg-neutral-950/60">
        <div className="mx-auto max-w-4xl px-4 py-14">
          <h2 className="mb-1 text-xl font-semibold text-neutral-100">
            Five live CAMARA signals
          </h2>
          <p className="mb-8 text-sm text-neutral-500">
            More than most teams use — via Nokia Network-as-Code
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {SIGNALS.map((s) => (
              <div key={s.name} className="rounded-lg border border-neutral-800 p-4">
                <p className="mb-1 text-sm font-medium text-neutral-200">{s.name}</p>
                <p className="text-xs text-neutral-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiators */}
      <section className="mx-auto max-w-4xl px-4 py-14">
        <h2 className="mb-8 text-xl font-semibold text-neutral-100">
          Why it&apos;s not a black box
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-sm font-medium text-emerald-400">Two ML branches, not one</p>
            <p className="text-sm text-neutral-500">
              A supervised stacking ensemble (XGBoost + Random Forest + MLP) catches known
              fraud patterns; an unsupervised autoencoder catches novel fraud the ensemble
              has never seen — by how badly it reconstructs the transaction.
            </p>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-emerald-400">Every decision is explained</p>
            <p className="text-sm text-neutral-500">
              SHAP attributions for the ensemble, per-feature reconstruction error for the
              autoencoder — visible on every transaction, not just in a report.
            </p>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-emerald-400">An AI agent decides, not a form</p>
            <p className="text-sm text-neutral-500">
              LangGraph, backed by Groq (with a Gemini fallback), decides which of the 5
              signals are worth checking per transaction — a small transfer to a known
              beneficiary needs less scrutiny than a large one to someone new.
            </p>
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-emerald-400">Degrades gracefully</p>
            <p className="text-sm text-neutral-500">
              Cached fallback responses mean a sandbox rate limit or network hiccup never
              takes the system down — live in production, live in this demo.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
